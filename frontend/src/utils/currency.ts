import {useBrandingStore} from '@store/brandingStore';

export const SUPPORTED_CURRENCIES = new Set(['MAD', 'EUR', 'USD', 'XOF', 'XAF', 'GBP']);
export const SYMBOLS: Record<string, string> = {MAD: 'DH', EUR: '€', USD: '$', XOF: 'CFA', XAF: 'FCFA', GBP: '£'};

export function getCurrencyCode(currency?: string): string {
  const stored = useBrandingStore.getState().branding.currency;
  return SUPPORTED_CURRENCIES.has(currency || '') ? currency! : SUPPORTED_CURRENCIES.has(stored || '') ? stored : 'MAD';
}

export function getCurrencyUnit(currency?: string): string {
  return SYMBOLS[getCurrencyCode(currency)] || getCurrencyCode(currency);
}

/**
 * Retourne le montant nominal sans altération ni taux de conversion.
 * L'application utilise directement l'unité de monnaie sélectionnée par l'entreprise.
 */
export function convertAmount(value: number | string, _fromCurrency = 'MAD', _toCurrency?: string): number {
  const numeric = Number(value || 0);
  return Number.isFinite(numeric) ? numeric : 0;
}

/**
 * Formate un montant dans la devise active de l'entreprise SANS conversion de taux.
 * Le montant garde sa valeur nominale exacte et adopte l'unité de monnaie sélectionnée.
 */
export function formatMoney(value: number | string, currency?: string, _fromCurrency = 'MAD'): string {
  const numeric = Number(value || 0);
  const safeCurrency = getCurrencyCode(currency);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;

  const locale = safeCurrency === 'MAD' ? 'fr-MA' : safeCurrency === 'USD' ? 'en-US' : 'fr-FR';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `${safeValue.toFixed(2)} ${getCurrencyUnit(safeCurrency)}`;
  }
}

