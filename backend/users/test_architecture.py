from django.test import TestCase
from unittest.mock import patch
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient
from rest_framework import status
from users.models import Company, SignupEmailVerification, User, VerificationCode

class CompanyArchitectureTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

    @patch('users.views.send_company_welcome_email')
    def test_company_registration_saves_public_contact_without_phone_verification(self, _send_welcome):
        with patch('users.views.send_verification_code_email', return_value=True):
            send_code = self.client.post('/api/security/send-code/', {
                'target': 'admin@atelier.test',
                'type': 'EMAIL',
            }, format='json')
        self.assertEqual(send_code.status_code, status.HTTP_200_OK)
        verify_code = self.client.post('/api/security/verify-code/', {
            'target': 'ADMIN@ATELIER.TEST',
            'code': VerificationCode.objects.filter(target='admin@atelier.test').latest('id').code,
            'type': 'EMAIL',
        }, format='json')
        self.assertEqual(verify_code.status_code, status.HTTP_200_OK)
        self.assertTrue(verify_code.data['verified'])

        response = self.client.post('/api/companies/register/', {
            'company_name': 'Atelier Test',
            'company_username': 'atelier_test',
            'country': 'MA',
            'city': 'Casablanca',
            'region': 'Casablanca-Settat',
            'username': 'atelier_admin',
            'email': 'admin@atelier.test',
            'password': 'SecurePass123!',
            'first_name': 'Admin',
            'last_name': 'Atelier',
            'storefront_description': 'Une entreprise de test pour ses clients.',
            'sector': 'Artisanat',
            'contact_phone': '+212612345678',
            'contact_email': 'contact@atelier.test',
            'address': 'Casablanca',
            'website': 'https://atelier.test',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        company = Company.objects.get(pk=response.data['company']['id'])
        user = User.objects.get(username='atelier_admin')
        self.assertEqual(company.contact_phone, '+212612345678')
        self.assertEqual(company.contact_email, 'contact@atelier.test')
        self.assertEqual(company.country, 'MA')
        self.assertEqual(company.city, 'Casablanca')
        self.assertEqual(company.region, 'Casablanca-Settat')
        self.assertEqual(company.storefront_description, 'Une entreprise de test pour ses clients.')
        self.assertFalse(user.phone)
        self.assertFalse(user.phone_verified)
        self.assertFalse(SignupEmailVerification.objects.filter(email='admin@atelier.test').exists())

        company.storefront_enabled = True
        company.save(update_fields=['storefront_enabled'])
        store_response = self.client.get(f'/api/storefront/shops/{company.slug}/')
        self.assertEqual(store_response.status_code, status.HTTP_200_OK)
        self.assertEqual(store_response.data['contact_phone'], '+212612345678')
        self.assertEqual(store_response.data['website'], 'https://atelier.test')
        self.assertEqual(store_response.data['country'], 'MA')
        self.assertEqual(store_response.data['city'], 'Casablanca')
        self.assertEqual(store_response.data['region'], 'Casablanca-Settat')

        duplicate_email = self.client.post('/api/companies/register/', {
            'company_name': 'Deuxième entreprise',
            'country': 'MA',
            'city': 'Rabat',
            'region': 'Rabat-Salé-Kénitra',
            'username': 'another_admin',
            'email': 'ADMIN@ATELIER.TEST',
            'password': 'SecurePass123!',
        }, format='json')
        self.assertEqual(duplicate_email.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', duplicate_email.data)
        self.assertEqual(Company.objects.filter(created_by__email__iexact='admin@atelier.test').count(), 1)

    def test_company_registration_rejects_unsupported_country(self):
        response = self.client.post('/api/companies/register/', {
            'company_name': 'Entreprise Test',
            'country': 'US',
            'city': 'New York',
            'region': 'New York',
            'username': 'test_admin',
            'email': 'admin@example.test',
            'password': 'SecurePass123!',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('country', response.data)

    def test_company_registration_requires_a_verified_unique_email(self):
        payload = {
            'company_name': 'Entreprise Non Vérifiée',
            'country': 'FR',
            'city': 'Paris',
            'region': 'Île-de-France',
            'username': 'unverified_admin',
            'email': 'unverified@example.test',
            'password': 'SecurePass123!',
        }
        response = self.client.post('/api/companies/register/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)
        self.assertFalse(Company.objects.filter(name='Entreprise Non Vérifiée').exists())

        User.objects.create_user(
            username='existing_admin',
            email='already-used@example.test',
            password='SecurePass123!',
        )
        duplicate = self.client.post('/api/security/send-code/', {
            'target': 'ALREADY-USED@EXAMPLE.TEST',
            'type': 'EMAIL',
        }, format='json')
        self.assertEqual(duplicate.status_code, status.HTTP_400_BAD_REQUEST)

    def test_username_validation(self):
        # Valid username
        company = Company.objects.create(name="Tech Corp", company_username="tech_corp_01")
        user = User(
            username="admin@tech_01",
            email="tech@example.com",
            phone="+2250102030405",
            user_type='ADMIN',
            is_primary_admin=True,
            company=company
        )
        user.set_password("SecurePass123!")
        user.full_clean()
        user.save()
        self.assertEqual(user.username, "admin@tech_01")

        # Invalid username with uppercase
        user_invalid_case = User(
            username="Admin_Invalid",
            email="tech2@example.com",
            company=company
        )
        with self.assertRaises(ValidationError):
            user_invalid_case.full_clean()

        # Invalid username with spaces
        user_invalid_char = User(
            username="admin with space",
            email="tech3@example.com",
            company=company
        )
        with self.assertRaises(ValidationError):
            user_invalid_char.full_clean()

    @patch('users.views.send_verification_code_email', return_value=True)
    def test_verification_code_api_flow(self, _send_email):
        # 1. Send verification code
        resp = self.client.post('/api/security/send-code/', {
            'target': 'verify@example.com',
            'type': 'EMAIL'
        })
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        code = resp.data.get('dev_code') or VerificationCode.objects.filter(target='verify@example.com').latest('id').code
        self.assertIsNotNone(code)
        self.assertEqual(len(code), 6)

        # 2. Verify with wrong code
        bad_resp = self.client.post('/api/security/verify-code/', {
            'target': 'verify@example.com',
            'code': '000000',
            'type': 'EMAIL'
        })
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. Verify with correct code
        good_resp = self.client.post('/api/security/verify-code/', {
            'target': 'verify@example.com',
            'code': code,
            'type': 'EMAIL'
        })
        self.assertEqual(good_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(good_resp.data.get('verified'))

    def test_company_deletion_cascade_approach_a(self):
        company = Company.objects.create(name="Delete Me SARL", company_username="deleteme_01")
        primary_admin = User.objects.create_user(
            username="creator_admin",
            email="creator@example.com",
            phone="+2250700000001",
            password="Password123!",
            user_type='ADMIN',
            is_primary_admin=True,
            company=company
        )
        company.created_by = primary_admin
        company.save()

        seller = User.objects.create_user(
            username="seller_user",
            email="seller@example.com",
            phone="+2250700000002",
            password="Password123!",
            user_type='SELLER',
            is_primary_admin=False,
            company=company
        )

        from stock.models import Warehouse, StockLocation
        wh = Warehouse.objects.create(company=company, name="Test Warehouse", code="WH-DEL")
        StockLocation.objects.create(warehouse=wh, name="Zone 1", code="Z1")

        self.assertEqual(User.objects.filter(company=company).count(), 2)

        # Primary admin deletes company with password
        self.client.force_authenticate(user=primary_admin)
        response = self.client.delete('/api/company/settings/', {'password': 'Password123!'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Verify company and all its users are deleted (Approach A)
        self.assertFalse(Company.objects.filter(id=company.id).exists())
        self.assertFalse(User.objects.filter(username="creator_admin").exists())
        self.assertFalse(User.objects.filter(username="seller_user").exists())

    def test_2fa_login_flow(self):
        company = Company.objects.create(name="Secure Co", company_username="secure_co_01")
        user = User.objects.create_user(
            username="secure_admin",
            email="secure@example.com",
            phone="+2250711223344",
            password="SecurePass123!",
            user_type='ADMIN',
            is_primary_admin=True,
            two_factor_enabled=True,
            company=company
        )

        # Login attempt with 2FA enabled
        self.client.logout()
        login_resp = self.client.post('/api/login-app/', {
            'username': 'secure_admin',
            'password': 'SecurePass123!'
        })
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(login_resp.data.get('two_factor_required'))
        code = login_resp.data.get('dev_code')
        user_id = login_resp.data.get('user_id')
        self.assertIsNotNone(code)
        self.assertEqual(user_id, user.id)

        # Submit 2FA code
        verify_resp = self.client.post('/api/security/2fa/verify/', {
            'user_id': user_id,
            'code': code
        })
        self.assertEqual(verify_resp.status_code, status.HTTP_200_OK)
        self.assertIn('token', verify_resp.data)
        self.assertIn('user', verify_resp.data)
        self.assertEqual(verify_resp.data['user']['username'], 'secure_admin')
