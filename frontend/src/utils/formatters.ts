import {format as formatDateFns, isValid, parseISO} from 'date-fns';
import {formatMoney} from './currency';

/**
 * Formatage de date défensif. La plupart des dates de l'API sont des
 * DateTimeField Django (ISO 8601, toujours valides). Exception notable :
 * FactureClient.date / FactureFournisseur.date sont des CharField libres
 * côté backend (pas de garantie de format) — cet utilitaire évite un
 * crash si jamais une valeur inattendue arrive.
 */
export function formatDate(value: string | null | undefined, pattern = 'dd/MM/yyyy'): string {
  if (!value) return '—';
  const parsed = typeof value === 'string' ? parseISO(value) : value;
  const date = isValid(parsed) ? parsed : new Date(value);
  if (!isValid(date)) return value; // on affiche la valeur brute plutôt que de crasher
  return formatDateFns(date, pattern);
}

/** Formatage monétaire cohérent avec la devise active de l'entreprise. */
export function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'string' ? Number(value) : value;
  if (Number.isNaN(num)) return String(value);
  return formatMoney(num);
}
