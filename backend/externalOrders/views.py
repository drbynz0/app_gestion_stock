from django.db import transaction
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import ExternalOrder, OrderItem, GoodsReceipt, GoodsReceiptLine
from .serializers import ExternalOrderSerializer, GoodsReceiptSerializer
from users.tenancy import CompanyQuerysetMixin
from users.permissions_company import HasOrderPermission
from historical.utils import log_activity
from stock.services import record_movement, get_default_location
from stock.models import StockMovement, StockLocation


class ExternalOrderListCreateView(CompanyQuerysetMixin, generics.ListCreateAPIView):
    queryset = ExternalOrder.objects.all().order_by('-created_at')
    serializer_class = ExternalOrderSerializer
    permission_classes = [HasOrderPermission]

    def perform_create(self, serializer):
        order = serializer.save(company=self.request.user.company)
        log_activity(
            self.request.user.company,
            f"Commande fournisseur créée : #{getattr(order, 'order_num', order.id)}",
            "truck-delivery-outline",
        )


class ExternalOrderDetailView(CompanyQuerysetMixin, generics.RetrieveUpdateDestroyAPIView):
    queryset = ExternalOrder.objects.all()
    serializer_class = ExternalOrderSerializer
    permission_classes = [HasOrderPermission]

    def perform_destroy(self, instance):
        name = str(instance)
        instance.delete()
        log_activity(self.request.user.company, f"Commande fournisseur supprimée : {name}", "trash-can-outline")


class ExternalOrderReceiveView(APIView):
    """
    POST /api/external-orders/<id>/receive/
    Enregistre une réception (totale ou partielle) d'une commande fournisseur.
    Body optionnel :
    {
      "location_id": 1,
      "notes": "Livraison partielle palette 1",
      "idempotency_key": "uuid-...",
      "items": [
        {"order_item_id": 12, "accepted_quantity": 80, "damaged_quantity": 0, "notes": ""}
      ]
    }
    - Seule la quantité acceptée génère un StockMovement(RECEIPT) vers le stock disponible.
    - La quantité endommagée/refusée est tracée sans entrer en stock disponible.
    - Met à jour le statut ('processing' si partiel, 'completed' si tout est traité).
    """
    permission_classes = [HasOrderPermission]

    @transaction.atomic
    def post(self, request, pk):
        order = generics.get_object_or_404(
            ExternalOrder.objects.select_for_update(),
            pk=pk,
            company=request.user.company,
        )

        idempotency_key = request.data.get('idempotency_key') or request.headers.get('X-Idempotency-Key')
        if idempotency_key:
            existing_receipt = GoodsReceipt.objects.filter(
                company=request.user.company,
                idempotency_key=idempotency_key,
            ).first()
            if existing_receipt:
                return Response({
                    'detail': f'Réception déjà enregistrée pour la commande #{order.order_num}.',
                    'receipt': GoodsReceiptSerializer(existing_receipt).data,
                    'order': ExternalOrderSerializer(order).data,
                }, status=status.HTTP_200_OK)

        if order.status == 'completed':
            return Response(
                {'detail': f'La commande #{order.order_num} est déjà intégralement réceptionnée.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if order.status == 'cancelled':
            return Response(
                {'detail': f'La commande #{order.order_num} est annulée et ne peut pas être réceptionnée.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        location_id = request.data.get('location_id')
        if location_id:
            destination_location = generics.get_object_or_404(
                StockLocation, pk=location_id, warehouse__company=request.user.company
            )
        else:
            destination_location = get_default_location(request.user.company)

        payload_items = request.data.get('items')
        order_items_by_id = {
            item.id: item
            for item in order.external_items.select_for_update(of=('self',)).select_related('product').all()
        }

        if payload_items is None:
            # Compatibilité : tout le reliquat est accepté
            lines_to_process = [
                {
                    'order_item': item,
                    'accepted_quantity': item.remaining_quantity,
                    'damaged_quantity': 0,
                    'notes': '',
                }
                for item in order_items_by_id.values()
                if item.remaining_quantity > 0
            ]
        else:
            if not isinstance(payload_items, list) or len(payload_items) == 0:
                return Response(
                    {'detail': 'Veuillez fournir au moins une ligne à réceptionner.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            lines_to_process = []
            for entry in payload_items:
                item_id = entry.get('order_item_id')
                item = order_items_by_id.get(item_id)
                if not item:
                    return Response(
                        {'detail': f"Ligne de commande introuvable (id={item_id})."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                try:
                    accepted_qty = int(entry.get('accepted_quantity', 0) or 0)
                    damaged_qty = int(entry.get('damaged_quantity', 0) or 0)
                except (ValueError, TypeError):
                    return Response(
                        {'detail': 'Les quantités doivent être des entiers.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if accepted_qty < 0 or damaged_qty < 0:
                    return Response(
                        {'detail': 'Les quantités ne peuvent pas être négatives.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if accepted_qty == 0 and damaged_qty == 0:
                    continue
                if accepted_qty + damaged_qty > item.remaining_quantity:
                    return Response(
                        {
                            'detail': (
                                f"Quantité trop élevée pour {item.product_name} : "
                                f"reliquat restant {item.remaining_quantity}, demandé {accepted_qty + damaged_qty}."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                lines_to_process.append({
                    'order_item': item,
                    'accepted_quantity': accepted_qty,
                    'damaged_quantity': damaged_qty,
                    'notes': str(entry.get('notes', '') or '')[:255],
                })

        if not lines_to_process:
            return Response(
                {'detail': 'Aucune quantité à réceptionner.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        receipt = GoodsReceipt.objects.create(
            company=request.user.company,
            order=order,
            location=destination_location,
            received_by=request.user,
            notes=str(request.data.get('notes', '') or ''),
            idempotency_key=idempotency_key or None,
        )

        received_items = []
        for row in lines_to_process:
            item = row['order_item']
            accepted_qty = row['accepted_quantity']
            damaged_qty = row['damaged_quantity']

            GoodsReceiptLine.objects.create(
                receipt=receipt,
                order_item=item,
                accepted_quantity=accepted_qty,
                damaged_quantity=damaged_qty,
                notes=row['notes'],
            )

            item.received_quantity += accepted_qty
            item.damaged_quantity += damaged_qty
            item.save(update_fields=['received_quantity', 'damaged_quantity'])

            movement_id = None
            if accepted_qty > 0 and item.product:
                movement = record_movement(
                    company=request.user.company,
                    actor=request.user,
                    product=item.product,
                    movement_type=StockMovement.Type.RECEIPT,
                    quantity=accepted_qty,
                    to_location=destination_location,
                    reference=f"REC-{receipt.id}-{order.order_num}",
                    reason=f"Réception #{receipt.id} commande #{order.order_num} ({order.supplier_name})",
                )
                movement_id = movement.id

            received_items.append({
                'order_item_id': item.id,
                'product_id': item.product_id,
                'product_name': item.product_name,
                'accepted_quantity': accepted_qty,
                'damaged_quantity': damaged_qty,
                'remaining_quantity': item.remaining_quantity,
                'movement_id': movement_id,
            })

        # Statut de commande : completed si tout le reliquat est soldé, sinon processing (partiel)
        all_done = all(it.remaining_quantity == 0 for it in order_items_by_id.values())
        order.status = 'completed' if all_done else 'processing'
        order.save(update_fields=['status', 'updated_at'])

        log_activity(
            request.user.company,
            f"Réception #{receipt.id} ({'complète' if all_done else 'partielle'}) : #{order.order_num}",
            "package-down",
        )

        return Response({
            'detail': f"Réception #{receipt.id} validée ({'complète' if all_done else 'partielle'}) pour la commande #{order.order_num}.",
            'received_items': received_items,
            'receipt': GoodsReceiptSerializer(receipt).data,
            'order': ExternalOrderSerializer(order).data,
        }, status=status.HTTP_200_OK)
