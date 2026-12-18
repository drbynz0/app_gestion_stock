import {useBrandingStore} from '../src/store/brandingStore';
import {DEFAULT_BRANDING} from '../src/types/branding';

test('resets company identity while preserving app configuration after company deletion', () => {
  const store = useBrandingStore.getState();
  store.setBranding({
    appName: 'Mon application',
    companyName: 'Entreprise supprimée',
    apiBaseUrl: 'https://api.example.test',
    logoUri: 'data:image/png;base64,logo',
    primaryColor: '#123456',
  });
  store.markConfigured();

  useBrandingStore.getState().resetCompanyBranding();

  const {branding, isConfigured} = useBrandingStore.getState();
  expect(branding.appName).toBe('Mon application');
  expect(branding.companyName).toBe('');
  expect(branding.logoUri).toBeNull();
  expect(branding.primaryColor).toBe(DEFAULT_BRANDING.primaryColor);
  expect(branding.currency).toBe(DEFAULT_BRANDING.currency);
  expect(branding.apiBaseUrl).toBe('https://api.example.test');
  expect(isConfigured).toBe(true);

  useBrandingStore.getState().resetBranding();
});
