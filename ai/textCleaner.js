import nspell from "nspell";
import dictionary from "dictionary-en-us";
import { array as badWordsArray } from "badwords-list";

// Convert array to Set for faster lookup
const badWords = new Set(badWordsArray);

// Initialize spellchecker
let spell;
dictionary((err, dict) => {
  if (err) {
    console.error("Dictionary load failed:", err);
    return;
  }
  spell = nspell(dict);
});

/**
 * Clean text: spellcheck + basic profanity filter + formatting
 * @param {string} text
 * @returns {string} cleaned text
 */
export function cleanText(rawText) {
  if (!rawText) return "";

  let text = rawText.trim();

  // -------------------------------
  // 1️⃣ Profanity filter
  // -------------------------------
  text = text
    .split(/\s+/)
    .map(word => (badWords.has(word.toLowerCase()) ? "****" : word))
    .join(" ");

  // -------------------------------
  // 2️⃣ Spell correction (word-by-word)
  // -------------------------------
  if (spell) {
    const words = text.split(/\s+/);
    const correctedWords = words.map(word => {
      if (!spell.correct(word)) {
        const suggestions = spell.suggest(word);
        return suggestions.length ? suggestions[0] : word;
      }
      return word;
    });
    text = correctedWords.join(" ");
  }

  // -------------------------------
  // 3️⃣ Ensure line breaks before bullets and numbered points
  //    Also leave a blank line between points
  // -------------------------------
  // Matches - bullet points or numbers like 1) or 2.
  text = text.replace(/([^\n])(\n?\s*([*-]|\d+\)|\d+\.)\s+)/g, "$1\n\n$2");

  // -------------------------------
  // 4️⃣ Split into sentences, capitalize, and ensure full stop
  // -------------------------------
  const sentenceEnd = /([.!?])\s+|$/g;
  text = text
    .split(sentenceEnd)
    .filter(Boolean)
    .map(sentence => {
      const s = sentence.trim();
      if (!s) return "";
      // Capitalize first letter
      const capitalized = s.charAt(0).toUpperCase() + s.slice(1);
      // Add full stop if missing
      return /[.!?]$/.test(capitalized) ? capitalized : capitalized + ".";
    })
    .join(" ");

  // -------------------------------
  // 5️⃣ Preserve blank lines (replace multiple newlines with max 2)
  // -------------------------------
  text = text.replace(/\n{3,}/g, "\n\n");

  return text;
}
