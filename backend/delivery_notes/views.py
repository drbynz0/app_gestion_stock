from django.db import transaction
from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from .models import DeliveryNote
from .serializers import DeliveryNoteSerializer
from users.tenancy import CompanyQuerysetMixin, IsCompanyUser
from historical.utils import log_activity
from stock.services import record_movement, get_default_location
from stock.models import StockMovement
from products.models import Product


class DeliveryNoteViewSet(CompanyQuerysetMixin, viewsets.ModelViewSet):
    queryset = DeliveryNote.objects.all().order_by('-date')
    serializer_class = DeliveryNoteSerializer
    permission_classes = [IsCompanyUser]

    @transaction.atomic
    def perform_create(self, serializer):
        company = self.request.user.company
        note = serializer.save(company=company)
        source_location = get_default_location(company)

        # Générer atomiquement les mouvements de sortie de stock (ISSUE) pour chaque article
        for item in note.items.all():
            qty = item.quantity
            if qty <= 0:
                continue

            # Retrouver le produit par son code au sein de l'entreprise
            product = Product.objects.filter(company=company, code=item.product_code).first()
            if not product:
                # Recherche par nom si le code n'a pas matché
                product = Product.objects.filter(company=company, name=item.description).first()

            if product:
                try:
                    record_movement(
                        company=company,
                        actor=self.request.user,
                        product=product,
                        movement_type=StockMovement.Type.ISSUE,
                        quantity=qty,
                        from_location=source_location,
                        reference=f"BL-{note.note_number}",
                        reason=f"Sortie sur bon de livraison #{note.note_number} (Client: {note.client_name})",
                    )
                except ValueError as exc:
                    raise ValidationError({'stock': [str(exc)]})

        log_activity(
            company,
            f"Bon de livraison créé et stock décrémenté : #{getattr(note, 'note_number', note.id)}",
            "file-document-outline",
        )

    def perform_destroy(self, instance):
        ref = getattr(instance, 'note_number', instance.id)
        instance.delete()
        log_activity(self.request.user.company, f"Bon de livraison supprimé : #{ref}", "trash-can-outline")
