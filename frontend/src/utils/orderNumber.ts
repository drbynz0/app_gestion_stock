/**
 * Génère un identifiant lisible côté client (numéro de commande, de bon
 * de livraison...).
 *
 * IMPORTANT : ces numéros ne sont PAS générés automatiquement par le
 * backend (ce sont des CharField uniques, obligatoires, sans valeur par
 * défaut — voir internalOrders/models.py, externalOrders/models.py et
 * delivery_notes/models.py). Ce schéma (préfixe + timestamp + suffixe
 * aléatoire) évite les collisions en usage normal, mais si plusieurs
 * vendeurs travaillent hors-ligne puis synchronisent, envisagez de faire
 * générer ces numéros côté backend (évolution recommandée côté API).
 */
export function generateReference(prefix: 'CMD' | 'ACH' | 'BL'): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

/** @deprecated utiliser generateReference — conservé pour compatibilité */
export const generateOrderNumber = generateReference;
