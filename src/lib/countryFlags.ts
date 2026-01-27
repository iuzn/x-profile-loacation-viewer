/**
 * Country name to flag emoji mapping
 */
export const COUNTRY_FLAGS: Record<string, string> = {
  Afghanistan: '🇦🇫',
  Albania: '🇦🇱',
  Algeria: '🇩🇿',
  Argentina: '🇦🇷',
  Australia: '🇦🇺',
  Austria: '🇦🇹',
  Africa: '🌍',
  'Middle Africa': '🌍',
  'Eastern Africa': '🌍',
  'Northern Africa': '🌍',
  'Southern Africa': '🌍',
  'Western Africa': '🌍',
  Americas: '🌎',
  'Latin America': '🌎',
  'North America': '🌎',
  'South America': '🌎',
  'Central America': '🌎',
  Asia: '🌏',
  'Central Asia': '🌏',
  'Eastern Asia': '🌏',
  'South-eastern Asia': '🌏',
  'Southern Asia': '🌏',
  'South Asia': '🌏',
  'Western Asia': '🌏',
  'Middle East': '🌏',
  Bangladesh: '🇧🇩',
  Belgium: '🇧🇪',
  Brazil: '🇧🇷',
  Canada: '🇨🇦',
  Chile: '🇨🇱',
  China: '🇨🇳',
  Colombia: '🇨🇴',
  'Czech Republic': '🇨🇿',
  Denmark: '🇩🇰',
  Egypt: '🇪🇬',
  Europe: '🇪🇺',
  'Eastern Europe': '🇪🇺',
  'Northern Europe': '🇪🇺',
  'Southern Europe': '🇪🇺',
  'Western Europe': '🇪🇺',
  Finland: '🇫🇮',
  France: '🇫🇷',
  Germany: '🇩🇪',
  Greece: '🇬🇷',
  'Hong Kong': '🇭🇰',
  Hungary: '🇭🇺',
  India: '🇮🇳',
  Indonesia: '🇮🇩',
  Iran: '🇮🇷',
  Iraq: '🇮🇶',
  Ireland: '🇮🇪',
  Israel: '🇮🇱',
  Italy: '🇮🇹',
  Japan: '🇯🇵',
  Kenya: '🇰🇪',
  Malaysia: '🇲🇾',
  Mexico: '🇲🇽',
  Netherlands: '🇳🇱',
  'New Zealand': '🇳🇿',
  Nigeria: '🇳🇬',
  Norway: '🇳🇴',
  Oceania: '🌏',
  Pakistan: '🇵🇰',
  Philippines: '🇵🇭',
  Poland: '🇵🇱',
  Portugal: '🇵🇹',
  Romania: '🇷🇴',
  Russia: '🇷🇺',
  'Saudi Arabia': '🇸🇦',
  Singapore: '🇸🇬',
  'South Africa': '🇿🇦',
  Korea: '🇰🇷',
  'South Korea': '🇰🇷',
  Spain: '🇪🇸',
  Sweden: '🇸🇪',
  Switzerland: '🇨🇭',
  Taiwan: '🇹🇼',
  Thailand: '🇹🇭',
  Turkey: '🇹🇷',
  Ukraine: '🇺🇦',
  'United Arab Emirates': '🇦🇪',
  'United Kingdom': '🇬🇧',
  'United States': '🇺🇸',
  Venezuela: '🇻🇪',
  Vietnam: '🇻🇳',
  World: '🌐',
  Global: '🌐',
  Worldwide: '🌐',
};

/**
 * Get country flag emoji from country name
 * @param countryName - Country name to get flag for
 * @returns Flag emoji or null if not found
 */
export function getCountryFlag(
  countryName: string | null | undefined,
): string | null {
  if (!countryName) return null;

  const normalized = countryName.trim();
  const lowerNormalized = normalized.toLowerCase();

  // 1. Try exact match first (case-insensitive)
  for (const [country, flag] of Object.entries(COUNTRY_FLAGS)) {
    if (country.toLowerCase() === lowerNormalized) {
      return flag;
    }
  }

  // 2. Try to find if any country/region name is contained in the string
  // Sort by length descending to match "South Korea" before "Korea"
  const sortedNames = Object.keys(COUNTRY_FLAGS).sort(
    (a, b) => b.length - a.length,
  );

  for (const name of sortedNames) {
    if (lowerNormalized.includes(name.toLowerCase())) {
      // Check for word boundaries to avoid matching "India" in "Indiana"
      const regex = new RegExp(`\\b${name}\\b`, 'i');
      if (regex.test(normalized)) {
        return COUNTRY_FLAGS[name];
      }
    }
  }

  return null;
}
