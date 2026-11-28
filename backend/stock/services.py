from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from .models import InventoryLine, InventorySession, StockBalance, StockMovement, StockReturn, Warehouse, StockLocation
from products.models import Product


def get_default_location(company):
    """Retourne l'emplacement par défaut de l'entreprise (ou le crée si inexistant)."""
    location = StockLocation.objects.filter(warehouse__company=company, is_active=True).first()
    if not location:
        warehouse = Warehouse.objects.filter(company=company, is_active=True).first()
        if not warehouse:
            warehouse = Warehouse.objects.create(
                company=company,
                name='Entrepôt Principal',
                code='WH-MAIN',
            )
        location = StockLocation.objects.create(
            warehouse=warehouse,
            name='Zone Principale',
            code='LOC-A1',
        )
    return location


def _balance(company, product, location):
    balance, _ = StockBalance.objects.select_for_update().get_or_create(
        company=company, product=product, location=location, defaults={'quantity': 0}
    )
    return balance


def sync_product_stock(product):
    """Recalcule et synchronise atomiquement Product.stock depuis tous les StockBalance de l'entreprise."""
    total = StockBalance.objects.filter(
        company=product.company,
        product=product
    ).aggregate(total=Sum('quantity'))['total'] or 0
    Product.objects.filter(id=product.id).update(
        stock=total,
        available=(total > 0)
    )
    product.stock = total
    product.available = (total > 0)


@transaction.atomic
def record_movement(*, company, actor, product, movement_type, quantity, from_location=None, to_location=None, reference='', reason=''):
    """Persist an immutable movement and update balances atomically."""
    if quantity <= 0:
        raise ValueError('La quantité doit être strictement positive.')
    
    # Règle Métier 1 : Assigner l'emplacement par défaut si manquant lors d'une entrée/ajustement positif
    if movement_type == StockMovement.Type.RECEIPT and not to_location:
        to_location = get_default_location(company)
    elif movement_type == StockMovement.Type.ISSUE and not from_location:
        from_location = get_default_location(company)

    locations = [location for location in (from_location, to_location) if location]
    if any(location.warehouse.company_id != company.id for location in locations):
        raise ValueError("L'emplacement n'appartient pas à votre entreprise.")
    if product.company_id != company.id:
        raise ValueError("Le produit n'appartient pas à votre entreprise.")

    if movement_type in (StockMovement.Type.ISSUE, StockMovement.Type.TRANSFER) and not from_location:
        raise ValueError('Un emplacement source est requis.')
    if movement_type == StockMovement.Type.RECEIPT and not to_location:
        raise ValueError('Un emplacement de destination est requis.')
    if movement_type == StockMovement.Type.TRANSFER and (not to_location or to_location == from_location):
        raise ValueError('Le transfert requiert deux emplacements différents.')

    # Règle Métier 2 : Interdiction absolue de stock négatif sur l'emplacement source
    if from_location:
        source = _balance(company, product, from_location)
        if movement_type in (StockMovement.Type.ISSUE, StockMovement.Type.TRANSFER) and source.quantity < quantity:
            raise ValueError(
                f"Stock insuffisant sur l'emplacement {from_location.name} pour {product.name}. "
                f"Disponible : {source.quantity}, Demandé : {quantity}."
            )
        source.quantity -= quantity
        source.save(update_fields=['quantity', 'updated_at'])

    if to_location:
        destination = _balance(company, product, to_location)
        destination.quantity += quantity
        destination.save(update_fields=['quantity', 'updated_at'])

    movement = StockMovement.objects.create(
        company=company, created_by=actor, product=product, movement_type=movement_type,
        quantity=quantity, from_location=from_location, to_location=to_location,
        reference=reference, reason=reason,
    )

    # Synchronisation atomique du stock global du produit
    sync_product_stock(product)

    return movement


@transaction.atomic
def validate_inventory(*, inventory, actor):
    inventory = InventorySession.objects.select_for_update().get(pk=inventory.pk)
    if inventory.status == InventorySession.Status.VALIDATED:
        raise ValueError('Cet inventaire est déjà validé.')
    for line in InventoryLine.objects.select_related('product', 'location').filter(inventory=inventory):
        if line.counted_quantity is None:
            continue
        difference = line.counted_quantity - line.expected_quantity
        if difference == 0:
            continue
        record_movement(
            company=inventory.company, actor=actor, product=line.product,
            movement_type=StockMovement.Type.INVENTORY, quantity=abs(difference),
            from_location=line.location if difference < 0 else None,
            to_location=line.location if difference > 0 else None,
            reference=f'INV-{inventory.id}', reason=f'Inventaire : {inventory.name}',
        )
    inventory.status = InventorySession.Status.VALIDATED
    inventory.validated_at = timezone.now()
    inventory.save(update_fields=['status', 'validated_at'])
    return inventory


@transaction.atomic
def record_return(*, company, actor, product, return_type, condition, quantity, location=None, reference='', reason=''):
    """
    Enregistre un retour client ou fournisseur de manière atomique et traçable :
    - Retour client + RESTOCK : réintègre au stock disponible (RECEIPT)
    - Retour client + DAMAGED / SCRAP : tracé uniquement, n'ajoute PAS au stock disponible
    - Retour fournisseur + RETURN_TO_SUPPLIER / SCRAP : sort du stock disponible (ISSUE) avec contrôle de stock
    """
    if quantity <= 0:
        raise ValueError('La quantité retournée doit être strictement positive.')
    if product.company_id != company.id:
        raise ValueError("Le produit n'appartient pas à votre entreprise.")

    if not location:
        location = get_default_location(company)
    elif location.warehouse.company_id != company.id:
        raise ValueError("L'emplacement n'appartient pas à votre entreprise.")

    movement = None
    ref_label = reference or f"RET-{return_type[:3]}"
    reason_label = reason or f"Retour ({return_type} / {condition})"

    if return_type == StockReturn.ReturnType.CUSTOMER:
        if condition == StockReturn.Condition.RESTOCK:
            movement = record_movement(
                company=company,
                actor=actor,
                product=product,
                movement_type=StockMovement.Type.RECEIPT,
                quantity=quantity,
                to_location=location,
                reference=ref_label,
                reason=reason_label,
            )
        # DAMAGED ou SCRAP sur retour client : ne pas rendre disponible
    elif return_type == StockReturn.ReturnType.SUPPLIER:
        if condition in (StockReturn.Condition.RETURN_TO_SUPPLIER, StockReturn.Condition.SCRAP):
            movement = record_movement(
                company=company,
                actor=actor,
                product=product,
                movement_type=StockMovement.Type.ISSUE,
                quantity=quantity,
                from_location=location,
                reference=ref_label,
                reason=reason_label,
            )
    else:
        raise ValueError('Type de retour invalide.')

    return StockReturn.objects.create(
        company=company,
        product=product,
        return_type=return_type,
        condition=condition,
        quantity=quantity,
        location=location,
        reference=reference,
        reason=reason,
        movement=movement,
        created_by=actor,
    )
