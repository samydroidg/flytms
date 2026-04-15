// English to Hindi phonetic mapping for first letter search
// Maps English keyboard letters to Hindi consonants/vowels

export const englishToHindiMap: Record<string, string[]> = {
  // Vowels
  'a': ['अ', 'आ', 'ऐ', 'औ'],
  'e': ['ए', 'ऐ'],
  'i': ['इ', 'ई'],
  'o': ['ओ', 'औ'],
  'u': ['उ', 'ऊ'],
  
  // Consonants
  'k': ['क', 'ख'],
  'g': ['ग', 'घ'],
  'c': ['च', 'छ', 'क'],
  'j': ['ज', 'झ'],
  't': ['त', 'थ', 'ट', 'ठ'],
  'd': ['द', 'ध', 'ड', 'ढ'],
  'n': ['न', 'ण'],
  'p': ['प', 'फ'],
  'b': ['ब', 'भ'],
  'm': ['म'],
  'y': ['य'],
  'r': ['र'],
  'l': ['ल'],
  'v': ['व'],
  'w': ['व'],
  's': ['स', 'श', 'ष'],
  'h': ['ह'],
  
  // Aspirated consonants
  'kh': ['ख'],
  'gh': ['घ'],
  'ch': ['छ', 'च'],
  'jh': ['झ'],
  'th': ['थ', 'ठ'],
  'dh': ['ध', 'ढ'],
  'ph': ['फ'],
  'bh': ['भ'],
  'sh': ['श', 'ष'],
};

// Common English to Hindi transliteration patterns
export const transliterationPatterns: Record<string, string[]> = {
  'pankaj': ['पंकज', 'पङ्कज'],
  'kumar': ['कुमार'],
  'singh': ['सिंह', 'सिङ्ह'],
  'ram': ['राम'],
  'shyam': ['श्याम'],
  'krishna': ['कृष्ण', 'कृष्णा'],
  'krishi': ['कृषि'],
  'sewa': ['सेवा'],
  'kendra': ['केंद्र', 'केन्द्र'],
  'traders': ['ट्रेडर्स'],
  'enterprises': ['एंटरप्राइजेस', 'इंटरप्राइजेस'],
  'industries': ['इंडस्ट्रीज'],
  'agro': ['एग्रो'],
  'farm': ['फार्म'],
  'dairy': ['डेयरी'],
  'transport': ['ट्रांसपोर्ट'],
  'logistics': ['लॉजिस्टिक्स'],
};

/**
 * Get Hindi characters that match an English input
 * Supports both single letter phonetic matching and word-level transliteration
 */
export function getHindiMatches(englishInput: string): string[] {
  const input = englishInput.toLowerCase().trim();
  if (!input) return [];
  
  const matches: string[] = [];
  
  // Check for multi-character mappings first (like 'kh', 'gh', etc.)
  if (input.length >= 2) {
    const twoChar = input.substring(0, 2);
    if (englishToHindiMap[twoChar]) {
      matches.push(...englishToHindiMap[twoChar]);
    }
  }
  
  // Check single character mapping
  const firstChar = input[0];
  if (englishToHindiMap[firstChar]) {
    matches.push(...englishToHindiMap[firstChar]);
  }
  
  // Check transliteration patterns for longer inputs
  if (input.length >= 3) {
    Object.entries(transliterationPatterns).forEach(([english, hindiVariants]) => {
      if (english.startsWith(input) || input.startsWith(english)) {
        matches.push(...hindiVariants);
      }
    });
  }
  
  return [...new Set(matches)]; // Remove duplicates
}

/**
 * Check if a Hindi name matches the English search query
 * Uses phonetic matching for first letter and substring matching for longer queries
 */
export function matchesHindiName(hindiName: string, englishQuery: string): boolean {
  if (!hindiName || !englishQuery) return false;
  
  const query = englishQuery.toLowerCase().trim();
  const hindiMatches = getHindiMatches(query);
  
  // Check if Hindi name starts with any of the matched Hindi characters
  for (const hindiChar of hindiMatches) {
    if (hindiName.startsWith(hindiChar)) {
      return true;
    }
  }
  
  // For longer queries, check if any transliteration pattern matches
  if (query.length >= 3) {
    for (const hindiPattern of hindiMatches) {
      if (hindiName.includes(hindiPattern)) {
        return true;
      }
    }
  }
  
  return false;
}
