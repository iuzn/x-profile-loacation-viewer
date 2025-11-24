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

  // Try exact match first
  if (COUNTRY_FLAGS[countryName]) {
    return COUNTRY_FLAGS[countryName];
  }

  // Try case-insensitive match
  const normalized = countryName.trim();
  for (const [country, flag] of Object.entries(COUNTRY_FLAGS)) {
    if (country.toLowerCase() === normalized.toLowerCase()) {
      return flag;
    }
  }

  return null;
}
