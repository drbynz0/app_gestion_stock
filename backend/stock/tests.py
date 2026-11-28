from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from users.models import Company, User
from products.models import Category, Product
from stock.models import Warehouse, StockLocation, StockBalance, StockMovement, InventorySession, InventoryLine
from stock.services import record_movement, validate_inventory
from externalOrders.models import ExternalOrder, OrderItem as ExternalOrderItem


class StockBusinessRulesTestCase(TestCase):
    def setUp(self):
        self.company = Company.objects.create(name="Stock Corp", slug="stock-corp", company_username="stock_corp")
        self.user = User.objects.create_user(
            username="admin@stock_corp",
            email="admin@stockcorp.com",
            phone="+2250101010101",
            password="Password123!",
            user_type='ADMIN',
            is_primary_admin=True,
            company=self.company,
        )
        self.other_company = Company.objects.create(name="Other Corp", slug="other-corp", company_username="other_corp")
        self.other_user = User.objects.create_user(
            username="admin@other_corp",
            email="admin@othercorp.com",
            phone="+2250202020202",
            password="Password123!",
            user_type='ADMIN',
            is_primary_admin=True,
            company=self.other_company,
        )

        self.warehouse = Warehouse.objects.create(company=self.company, name="Entrepôt Principal", code="WH-MAIN")
        self.loc_a = StockLocation.objects.create(warehouse=self.warehouse, name="Zone A", code="LOC-A")
        self.loc_b = StockLocation.objects.create(warehouse=self.warehouse, name="Zone B", code="LOC-B")

        self.category = Category.objects.create(company=self.company, name="Informatique")
        self.product = Product.objects.create(
            company=self.company,
            name="Clavier Mécanique",
            marque="Logi",
            code="CLAV-001",
            category=self.category,
            stock=0,
            purchase_price="50.00",
            price="80.00",
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_purchase_order_and_idempotent_receipt(self):
        """Une commande fournisseur ne modifie pas le stock ; seule la réception l'augmente (1 seule fois)."""
        order = ExternalOrder.objects.create(
            company=self.company,
            order_num="EXT-1001",
            supplier_id=1,
            supplier_name="Fournisseur Alpha",
            payment_method="virement",
            total_price="500.00",
            total_paid="0.00",
            remaining_price="500.00",
            status="pending",
        )
        ExternalOrderItem.objects.create(
            order=order,
            product=self.product,
            product_ref=self.product.code,
            product_name=self.product.name,
            quantity=10,
            price="50.00",
        )

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 0)

        # Première réception valide
        resp = self.client.post(f'/api/external-orders/{order.id}/receive/', {'location_id': self.loc_a.id}, format='json')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)
        self.assertEqual(StockBalance.objects.get(product=self.product, location=self.loc_a).quantity, 10)

        # Deuxième réception doit être refusée (idempotence)
        resp2 = self.client.post(f'/api/external-orders/{order.id}/receive/', {'location_id': self.loc_a.id}, format='json')
        self.assertEqual(resp2.status_code, status.HTTP_400_BAD_REQUEST)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

    def test_delivery_note_decrements_stock_and_forbids_negative(self):
        """Un bon de livraison décrémente le stock et bloque toute sortie dépassant le disponible."""
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=5,
            to_location=self.loc_a,
            reference="INIT-1",
        )
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

        # Tentative de livraison de 8 unités (> 5 disponibles) -> refusée
        bad_payload = {
            "note_number": "BL-FAIL-1",
            "date": timezone.now().isoformat(),
            "client_name": "Client Test",
            "prepared_by": "Vendeur",
            "order_num": "ORD-1",
            "items": [{"product_code": "CLAV-001", "description": "Clavier", "quantity": 8, "unit_price": 80.0}],
        }
        resp_fail = self.client.post('/api/delivery-notes/', bad_payload, format='json')
        self.assertEqual(resp_fail.status_code, status.HTTP_400_BAD_REQUEST)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

        # Livraison valide de 3 unités -> stock passe à 2
        ok_payload = {
            "note_number": "BL-OK-1",
            "date": timezone.now().isoformat(),
            "client_name": "Client Test",
            "prepared_by": "Vendeur",
            "order_num": "ORD-2",
            "items": [{"product_code": "CLAV-001", "description": "Clavier", "quantity": 3, "unit_price": 80.0}],
        }
        resp_ok = self.client.post('/api/delivery-notes/', ok_payload, format='json')
        self.assertEqual(resp_ok.status_code, status.HTTP_201_CREATED)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 2)

    def test_transfer_preserves_global_stock(self):
        """Un transfert entre deux emplacements conserve le stock total du produit."""
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=12,
            to_location=self.loc_a,
        )
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.TRANSFER,
            quantity=4,
            from_location=self.loc_a,
            to_location=self.loc_b,
        )

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 12)
        self.assertEqual(StockBalance.objects.get(product=self.product, location=self.loc_a).quantity, 8)
        self.assertEqual(StockBalance.objects.get(product=self.product, location=self.loc_b).quantity, 4)

    def test_inventory_validation_and_idempotence(self):
        """La validation d'inventaire ajuste le stock et bloque toute double validation."""
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=10,
            to_location=self.loc_a,
        )
        inv = InventorySession.objects.create(
            company=self.company,
            warehouse=self.warehouse,
            name="Inventaire Mensuel",
            status=InventorySession.Status.COUNTING,
            created_by=self.user,
        )
        InventoryLine.objects.create(
            inventory=inv,
            product=self.product,
            location=self.loc_a,
            expected_quantity=10,
            counted_quantity=7,
        )

        validate_inventory(inventory=inv, actor=self.user)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 7)

        with self.assertRaises(ValueError):
            validate_inventory(inventory=inv, actor=self.user)

    def test_multi_tenant_isolation_and_summary(self):
        """Une autre entreprise ne peut pas réceptionner une commande étrangère, et summary reflète le stock réel."""
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=4,
            to_location=self.loc_a,
        )
        summary_resp = self.client.get('/api/stock/summary/')
        self.assertEqual(summary_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(summary_resp.data['total_stock_units'], 4)
        self.assertEqual(summary_resp.data['total_stock_purchase_value'], 200.0)
        self.assertEqual(summary_resp.data['low_stock_count'], 1)

        order = ExternalOrder.objects.create(
            company=self.company,
            order_num="EXT-PRIV-1",
            supplier_id=1,
            supplier_name="Fournisseur Privé",
            payment_method="cash",
            total_price="100.00",
            total_paid="0.00",
            remaining_price="100.00",
            status="pending",
        )
        other_client = APIClient()
        other_client.force_authenticate(user=self.other_user)
        resp = other_client.post(f'/api/external-orders/{order.id}/receive/')
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    def test_partial_receipt_and_damaged_units(self):
        """Réception partielle en plusieurs fois + unités endommagées exclues du stock disponible."""
        order = ExternalOrder.objects.create(
            company=self.company,
            order_num="EXT-PART-100",
            supplier_id=1,
            supplier_name="Fournisseur Beta",
            payment_method="virement",
            total_price="1000.00",
            total_paid="0.00",
            remaining_price="1000.00",
            status="pending",
        )
        item = ExternalOrderItem.objects.create(
            order=order,
            product=self.product,
            product_ref=self.product.code,
            product_name=self.product.name,
            quantity=100,
            price="10.00",
        )

        # Réception 1 : 80 acceptées, 5 endommagées -> stock +80, statut 'processing'
        resp1 = self.client.post(
            f'/api/external-orders/{order.id}/receive/',
            {
                'location_id': self.loc_a.id,
                'idempotency_key': 'key-part-1',
                'items': [{'order_item_id': item.id, 'accepted_quantity': 80, 'damaged_quantity': 5}],
            },
            format='json',
        )
        self.assertEqual(resp1.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        item.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(order.status, 'processing')
        self.assertEqual(self.product.stock, 80)
        self.assertEqual(item.remaining_quantity, 15)

        # Replay avec la même clé d'idempotence -> ne doit pas doubler le stock
        replay = self.client.post(
            f'/api/external-orders/{order.id}/receive/',
            {
                'location_id': self.loc_a.id,
                'idempotency_key': 'key-part-1',
                'items': [{'order_item_id': item.id, 'accepted_quantity': 80, 'damaged_quantity': 5}],
            },
            format='json',
        )
        self.assertEqual(replay.status_code, status.HTTP_200_OK)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 80)

        # Réception 2 : les 15 unités restantes -> statut 'completed', stock 95
        resp2 = self.client.post(
            f'/api/external-orders/{order.id}/receive/',
            {
                'location_id': self.loc_a.id,
                'idempotency_key': 'key-part-2',
                'items': [{'order_item_id': item.id, 'accepted_quantity': 15, 'damaged_quantity': 0}],
            },
            format='json',
        )
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(order.status, 'completed')
        self.assertEqual(self.product.stock, 95)

    def test_customer_and_supplier_returns(self):
        """Un retour client endommagé n'augmente pas le disponible ; un retour fournisseur décrémente."""
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=10,
            to_location=self.loc_a,
        )

        # Retour client endommagé -> stock reste à 10
        r_dmg = self.client.post(
            '/api/stock/returns/',
            {
                'product_id': self.product.id,
                'return_type': 'CUSTOMER',
                'condition': 'DAMAGED',
                'quantity': 2,
                'reference': 'BL-1',
                'reason': 'Boîte écrasée',
            },
            format='json',
        )
        self.assertEqual(r_dmg.status_code, status.HTTP_201_CREATED)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

        # Retour client réintégrable -> stock passe à 13
        r_ok = self.client.post(
            '/api/stock/returns/',
            {
                'product_id': self.product.id,
                'return_type': 'CUSTOMER',
                'condition': 'RESTOCK',
                'quantity': 3,
                'reference': 'BL-2',
            },
            format='json',
        )
        self.assertEqual(r_ok.status_code, status.HTTP_201_CREATED)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 13)

        # Retour fournisseur -> stock passe à 9
        r_sup = self.client.post(
            '/api/stock/returns/',
            {
                'product_id': self.product.id,
                'return_type': 'SUPPLIER',
                'condition': 'RETURN_TO_SUPPLIER',
                'quantity': 4,
                'reference': 'EXT-1',
            },
            format='json',
        )
        self.assertEqual(r_sup.status_code, status.HTTP_201_CREATED)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 9)

    def test_blind_inventory_and_rbac_validation(self):
        """En inventaire aveugle, le théorique est masqué avant comptage et un vendeur ne peut pas valider."""
        seller = User.objects.create_user(
            username="seller@stock_corp",
            email="seller@stockcorp.com",
            phone="+2250303030303",
            password="Password123!",
            user_type='SELLER',
            company=self.company,
        )
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=15,
            to_location=self.loc_a,
        )

        # Création session aveugle par admin
        create_resp = self.client.post(
            '/api/stock/inventories/',
            {'warehouse_id': self.warehouse.id, 'name': 'Inventaire Aveugle', 'is_blind': True},
            format='json',
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        inv_id = create_resp.data['id']
        line_id = create_resp.data['lines'][0]['id']
        self.assertIsNone(create_resp.data['lines'][0]['expected_quantity'])

        # Le vendeur compte 14 unités (autorisé), mais ne peut pas valider (403 Forbidden)
        seller_client = APIClient()
        seller_client.force_authenticate(user=seller)
        count_resp = seller_client.patch(
            f'/api/stock/inventories/{inv_id}/lines/{line_id}/',
            {'counted_quantity': 14},
            format='json',
        )
        self.assertEqual(count_resp.status_code, status.HTTP_200_OK)

        val_forbidden = seller_client.post(f'/api/stock/inventories/{inv_id}/validate/')
        self.assertEqual(val_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Après comptage, le théorique (15) devient visible pour analyse d'écart
        detail_resp = self.client.get(f'/api/stock/inventories/{inv_id}/')
        self.assertEqual(detail_resp.data['lines'][0]['expected_quantity'], 15)

        # L'admin valide l'inventaire -> stock ajusté à 14
        val_ok = self.client.post(f'/api/stock/inventories/{inv_id}/validate/')
        self.assertEqual(val_ok.status_code, status.HTTP_200_OK)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 14)

    def test_alerts_and_csv_export(self):
        """Vérifie le centre d'alertes réelles et l'export CSV UTF-8 du journal des mouvements."""
        # Produit à 0 -> rupture détectée dans /api/stock/alerts/
        alerts_resp = self.client.get('/api/stock/alerts/')
        self.assertEqual(alerts_resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(alerts_resp.data['out_of_stock']), 1)

        # Création d'un mouvement puis export CSV
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=3,
            to_location=self.loc_a,
            reference="EXP-1",
        )
        csv_resp = self.client.get('/api/stock/export-csv/')
        self.assertEqual(csv_resp.status_code, status.HTTP_200_OK)
        self.assertIn('text/csv', csv_resp['Content-Type'])
        content = csv_resp.content.decode('utf-8')
        self.assertIn('CLAV-001', content)
        self.assertIn('EXP-1', content)

    def test_custom_threshold_and_delivery_note_reversal(self):
        """Vérifie le seuil d'alerte personnalisé et la contrepassation lors de l'annulation d'un BL."""
        self.product.min_stock_threshold = 10
        self.product.save(update_fields=['min_stock_threshold'])

        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=8,
            to_location=self.loc_a,
        )

        # 8 <= 10 -> doit remonter en low_stock
        alerts_resp = self.client.get('/api/stock/alerts/')
        self.assertEqual(alerts_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(alerts_resp.data['low_stock']), 1)

        # Création d'un BL de 3 unités -> stock passe à 5
        bl_resp = self.client.post(
            '/api/delivery-notes/',
            {
                'note_number': 'BL-REV-1',
                'date': timezone.now().isoformat(),
                'client_name': 'Client Rev',
                'prepared_by': 'Vendeur',
                'order_num': 'ORD-REV-1',
                'items': [{'product_code': 'CLAV-001', 'description': 'Clavier', 'quantity': 3, 'unit_price': 80.0}],
            },
            format='json',
        )
        self.assertEqual(bl_resp.status_code, status.HTTP_201_CREATED)
        bl_id = bl_resp.data['id']
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

        # Annulation/suppression du BL -> contrepassation réintègre les 3 unités (stock revient à 8)
        del_resp = self.client.delete(f'/api/delivery-notes/{bl_id}/')
        self.assertEqual(del_resp.status_code, status.HTTP_204_NO_CONTENT)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 8)
        self.assertTrue(
            StockMovement.objects.filter(
                company=self.company,
                product=self.product,
                reference='ANNUL-BL-BL-REV-1',
                movement_type=StockMovement.Type.RECEIPT,
            ).exists()
        )

    def test_internal_order_reserves_available_without_premature_physical_issue(self):
        """Une commande client diminue le disponible (réservation) sans diminuer le stock physique."""
        record_movement(
            company=self.company,
            actor=self.user,
            product=self.product,
            movement_type=StockMovement.Type.RECEIPT,
            quantity=10,
            to_location=self.loc_a,
        )

        # Commande client de 6 unités -> physique reste 10, réservé 6, disponible 4
        ord_payload = {
            'order_num': 'CMD-RES-1',
            'client_id': 1,
            'client_name': 'Client Alpha',
            'type': 'inStore',
            'payment_method': 'cash',
            'total_price': '480.00',
            'total_paid': '0.00',
            'remaining_price': '480.00',
            'status': 'pending',
            'items': [{
                'product': self.product.id,
                'product_ref': self.product.code,
                'product_name': self.product.name,
                'quantity': 6,
                'price': '80.00',
            }],
        }
        r1 = self.client.post('/api/internal-orders/', ord_payload, format='json')
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)  # Physique inchangé

        prod_resp = self.client.get(f'/api/products/details/{self.product.id}/')
        self.assertEqual(prod_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(prod_resp.data['reserved_stock'], 6)
        self.assertEqual(prod_resp.data['available_stock'], 4)

        # Deuxième commande de 5 unités (> 4 disponibles) -> refusée !
        ord_payload['order_num'] = 'CMD-RES-2'
        ord_payload['items'][0]['quantity'] = 5
        r2 = self.client.post('/api/internal-orders/', ord_payload, format='json')
        self.assertEqual(r2.status_code, status.HTTP_400_BAD_REQUEST)
