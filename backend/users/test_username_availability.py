from django.test import TestCase
from django.test import override_settings
from unittest.mock import patch
from rest_framework import status
from rest_framework.test import APIClient

from users.models import Company, User, VerificationCode


class UsernameAvailabilityApiTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_check_only_reports_valid_username_availability(self):
        User.objects.create_user(username='existing_user', password='Password123!')
        User.objects.create_user(username='existing_email', email='taken@example.test', password='Password123!')
        Company.objects.create(name='Existing company', slug='existing-company', company_username='existing_company')

        available = self.client.post('/api/security/send-code/', {
            'target': 'New_User',
            'type': 'USERNAME',
            'check_only': True,
        }, format='json')
        self.assertEqual(available.status_code, status.HTTP_200_OK)
        self.assertTrue(available.data['available'])

        taken = self.client.post('/api/security/send-code/', {
            'target': 'EXISTING_USER',
            'type': 'USERNAME',
            'check_only': True,
        }, format='json')
        self.assertEqual(taken.status_code, status.HTTP_200_OK)
        self.assertFalse(taken.data['available'])
        self.assertIn("déjà utilisé", taken.data['message'])

        invalid = self.client.post('/api/security/send-code/', {
            'target': 'bad-name',
            'type': 'USERNAME',
            'check_only': True,
        }, format='json')
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(VerificationCode.objects.exists())

        used_email = self.client.post('/api/security/send-code/', {
            'target': 'TAKEN@example.test',
            'type': 'EMAIL',
            'check_only': True,
        }, format='json')
        self.assertEqual(used_email.status_code, status.HTTP_200_OK)
        self.assertFalse(used_email.data['available'])

        used_company_username = self.client.post('/api/security/send-code/', {
            'target': 'EXISTING_COMPANY',
            'type': 'COMPANY_USERNAME',
            'check_only': True,
        }, format='json')
        self.assertEqual(used_company_username.status_code, status.HTTP_200_OK)
        self.assertFalse(used_company_username.data['available'])

        available_company_username = self.client.post('/api/security/send-code/', {
            'target': 'new_company',
            'type': 'COMPANY_USERNAME',
            'check_only': True,
        }, format='json')
        self.assertEqual(available_company_username.status_code, status.HTTP_200_OK)
        self.assertTrue(available_company_username.data['available'])

    @override_settings(DEBUG=False)
    @patch('users.views.send_verification_code_email', return_value=True)
    def test_email_verification_code_is_not_exposed_in_production(self, _send_email):
        response = self.client.post('/api/security/send-code/', {
            'target': 'new@example.test',
            'type': 'EMAIL',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn('dev_code', response.data)

    @override_settings(DEBUG=False)
    @patch('users.views.send_verification_code_email', return_value=False)
    def test_email_send_failure_is_returned_and_code_removed(self, _send_email):
        response = self.client.post('/api/security/send-code/', {
            'target': 'new@example.test',
            'type': 'EMAIL',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertFalse(VerificationCode.objects.filter(target='new@example.test').exists())
