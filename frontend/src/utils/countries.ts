export interface CountryItem {
  code: string;       // ISO 3166-1 alpha-2
  name: string;       // Nom en français
  dialCode: string;   // Ex: +212, +33
  flag: string;       // Emoji drapeau
}

export const COUNTRIES: CountryItem[] = [
  // Prioritaires / Afrique du Nord & Francophonie
  {code: 'MA', name: 'Maroc', dialCode: '+212', flag: '🇲🇦'},
  {code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷'},
  {code: 'DZ', name: 'Algérie', dialCode: '+213', flag: '🇩🇿'},
  {code: 'TN', name: 'Tunisie', dialCode: '+216', flag: '🇹🇳'},
  {code: 'SN', name: 'Sénégal', dialCode: '+221', flag: '🇸🇳'},
  {code: 'CI', name: "Côte d'Ivoire", dialCode: '+225', flag: '🇨🇮'},
  {code: 'CM', name: 'Cameroun', dialCode: '+237', flag: '🇨🇲'},
  {code: 'ML', name: 'Mali', dialCode: '+223', flag: '🇲🇱'},
  {code: 'GN', name: 'Guinée', dialCode: '+224', flag: '🇬🇳'},
  {code: 'CD', name: 'RD Congo', dialCode: '+243', flag: '🇨🇩'},
  {code: 'CG', name: 'Congo-Brazzaville', dialCode: '+242', flag: '🇨🇬'},
  {code: 'GA', name: 'Gabon', dialCode: '+241', flag: '🇬🇦'},
  {code: 'BF', name: 'Burkina Faso', dialCode: '+226', flag: '🇧🇫'},
  {code: 'BJ', name: 'Bénin', dialCode: '+229', flag: '🇧🇯'},
  {code: 'TG', name: 'Togo', dialCode: '+228', flag: '🇹🇬'},
  {code: 'NE', name: 'Niger', dialCode: '+227', flag: '🇳🇪'},
  {code: 'MR', name: 'Mauritanie', dialCode: '+222', flag: '🇲🇷'},
  {code: 'MG', name: 'Madagascar', dialCode: '+261', flag: '🇲🇬'},
  {code: 'TD', name: 'Tchad', dialCode: '+235', flag: '🇹🇩'},
  {code: 'CF', name: 'Centrafrique', dialCode: '+236', flag: '🇨🇫'},
  {code: 'KM', name: 'Comores', dialCode: '+269', flag: '🇰🇲'},
  {code: 'DJ', name: 'Djibouti', dialCode: '+253', flag: '🇩🇯'},
  // Europe
  {code: 'BE', name: 'Belgique', dialCode: '+32', flag: '🇧🇪'},
  {code: 'CH', name: 'Suisse', dialCode: '+41', flag: '🇨🇭'},
  {code: 'ES', name: 'Espagne', dialCode: '+34', flag: '🇪🇸'},
  {code: 'DE', name: 'Allemagne', dialCode: '+49', flag: '🇩🇪'},
  {code: 'IT', name: 'Italie', dialCode: '+39', flag: '🇮🇹'},
  {code: 'GB', name: 'Royaume-Uni', dialCode: '+44', flag: '🇬🇧'},
  {code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹'},
  {code: 'NL', name: 'Pays-Bas', dialCode: '+31', flag: '🇳🇱'},
  {code: 'LU', name: 'Luxembourg', dialCode: '+352', flag: '🇱🇺'},
  {code: 'TR', name: 'Turquie', dialCode: '+90', flag: '🇹🇷'},
  {code: 'RU', name: 'Russie', dialCode: '+7', flag: '🇷🇺'},
  // Amériques
  {code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦'},
  {code: 'US', name: 'États-Unis', dialCode: '+1', flag: '🇺🇸'},
  {code: 'BR', name: 'Brésil', dialCode: '+55', flag: '🇧🇷'},
  {code: 'MX', name: 'Mexique', dialCode: '+52', flag: '🇲🇽'},
  {code: 'AR', name: 'Argentine', dialCode: '+54', flag: '🇦🇷'},
  // Moyen-Orient & Asie
  {code: 'AE', name: 'Émirats Arabes Unis', dialCode: '+971', flag: '🇦🇪'},
  {code: 'SA', name: 'Arabie Saoudite', dialCode: '+966', flag: '🇸🇦'},
  {code: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦'},
  {code: 'KW', name: 'Koweït', dialCode: '+965', flag: '🇰🇼'},
  {code: 'EG', name: 'Égypte', dialCode: '+20', flag: '🇪🇬'},
  {code: 'CN', name: 'Chine', dialCode: '+86', flag: '🇨🇳'},
  {code: 'JP', name: 'Japon', dialCode: '+81', flag: '🇯🇵'},
  {code: 'IN', name: 'Inde', dialCode: '+91', flag: '🇮🇳'},
  {code: 'KR', name: 'Corée du Sud', dialCode: '+82', flag: '🇰🇷'},
  // Océanie & Autres
  {code: 'AU', name: 'Australie', dialCode: '+61', flag: '🇦🇺'},
  {code: 'ZA', name: 'Afrique du Sud', dialCode: '+27', flag: '🇿🇦'},
  {code: 'NG', name: 'Nigéria', dialCode: '+234', flag: '🇳🇬'},
  {code: 'GH', name: 'Ghana', dialCode: '+233', flag: '🇬🇭'},
  {code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪'},
];

export const DEFAULT_COUNTRY: CountryItem = COUNTRIES[0]; // Maroc (+212)

/**
 * Tente de décomposer un numéro brut (ex: "+33612345678" ou "0612345678")
 * en indicatif pays et numéro national.
 */
export function parsePhoneNumber(raw: string | null | undefined, fallbackCountry = DEFAULT_COUNTRY): {
  country: CountryItem;
  nationalNumber: string;
} {
  if (!raw || !raw.trim()) {
    return {country: fallbackCountry, nationalNumber: ''};
  }

  const clean = raw.trim();

  // Si commence par '+' : recherche du pays par indicatif le plus long d'abord
  if (clean.startsWith('+')) {
    const sorted = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length);
    for (const c of sorted) {
      if (clean.startsWith(c.dialCode)) {
        const national = clean.slice(c.dialCode.length).trim();
        return {country: c, nationalNumber: national};
      }
    }
  }

  // Si commence par '00' (ex: 0033612345678)
  if (clean.startsWith('00')) {
    const withPlus = '+' + clean.slice(2);
    return parsePhoneNumber(withPlus, fallbackCountry);
  }

  // Sinon numéro local national
  return {country: fallbackCountry, nationalNumber: clean};
}

/**
 * Combine le pays et le numéro national en format standardisé E.164.
 * Si le numéro national commence par 0, retire le 0 initial.
 */
export function buildInternationalNumber(country: CountryItem, national: string): string {
  const digitsOnly = national.replace(/\D/g, '');
  if (!digitsOnly) return '';
  const sanitized = digitsOnly.startsWith('0') ? digitsOnly.slice(1) : digitsOnly;
  return `${country.dialCode}${sanitized}`;
}
