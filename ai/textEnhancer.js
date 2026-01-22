import nlp from "compromise";
import { cleanText } from "./textCleaner.js";

export function enhanceText(rawText, context = "general") {
  if (!rawText || rawText.trim().length === 0) return "";

  let text = rawText;

  // 1️⃣ Ensure line breaks before bullets or numbers
  // Add a newline before any line starting with bullet or number
  text = text.replace(/([^\n])(\n?\s*([*-]|\d+\)|\d+\.)\s+)/g, "$1\n$2");

  // 2️⃣ Use compromise to capitalize first letter of sentences
  const doc = nlp(text);
  doc.sentences().toTitleCase(); 
  let enhanced = doc.text();

  // 3️⃣ Context-based expansion
  if (context === "scope") {
    enhanced = `
The scope of works includes the following activities:

${enhanced}

All works shall be carried out in accordance with industry standards,
ensuring quality workmanship, safety compliance, and timely completion.
`.trim();
  }

  if (context === "remarks") {
    enhanced = `
Please note the following:

${enhanced}

All prices are subject to confirmation and may vary depending on site
conditions, availability of materials, and final client requirements.
`.trim();
  }

  // 4️⃣ Spellcheck + profanity filter (preserves line breaks)
  enhanced = cleanText(enhanced);

  // 5️⃣ Ensure every sentence ends with a period
  enhanced = enhanced.replace(/([^\.\!\?])(\s|$)/g, "$1.$2");

  return enhanced;
}
