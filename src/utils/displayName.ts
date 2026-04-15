/**
 * Returns Hindi name if set, otherwise falls back to English name.
 * Covers consignors, consignees, and towns.
 */
export function displayName(nameEn: string, nameHi?: string | null): string {
  return nameHi?.trim() ? nameHi.trim() : nameEn;
}
