import { parseFrNum } from './storage';

export interface ParsedIngredient {
  index: number;
  raw: string;
  hasQty: boolean;
  qty: number;
  unit: string;
  rest: string;
  /** Short readable label for dropdown selectors */
  label: string;
  /** Original leading prefix (qty + unit) */
  originalPrefix: string;
}

const UNICODE_FRACTIONS: Record<string, string> = {
  '½': '0.5',
  '⅓': '0.3333',
  '⅔': '0.6667',
  '¼': '0.25',
  '¾': '0.75',
  '⅕': '0.2',
  '⅛': '0.125',
};

const KNOWN_UNITS_RE =
  /^(kg|gr|mg|g|ml|cl|dl|l|litr[io]|cucchiaiat[ae]|cucchiain[io]|cucchiaio|cucchiai|tazzin[ae]|tazz[ae]|pizzic(?:o|hi)|fett[ae]|spicchi(?:o)?|fogl(?:ia|ie)|bacch[ae]|fiocch[io]|scagli[ae]|gocci[ae]|stimm[io]|piezz[io])\b/i;

function parseQtyToken(token: string): number {
  const cleaned = token.trim();
  if (cleaned.includes('/')) {
    const [num, den] = cleaned.split('/').map((p) => parseFrNum(p));
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      return num / den;
    }
    return NaN;
  }
  return parseFrNum(cleaned);
}

/**
 * Parses a recipe ingredient block into structured lines.
 * Only the leading quantity of each line is extracted so numbers inside
 * descriptions (e.g. "48 ore", "1923", "24 carati") are never altered.
 */
export function parseIngredients(text: string): ParsedIngredient[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((raw, index) => {
      const normalized = raw.replace(
        /^[½⅓⅔¼¾⅕⅛]/,
        (ch) => UNICODE_FRACTIONS[ch] ?? ch
      );
      const match = normalized.match(
        /^(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)\s*(.*)$/
      );
      if (!match) {
        return {
          index,
          raw,
          hasQty: false,
          qty: 0,
          unit: '',
          rest: raw,
          label: raw,
          originalPrefix: '',
        };
      }

      const qty = parseQtyToken(match[1]);
      if (!Number.isFinite(qty) || qty <= 0) {
        return {
          index,
          raw,
          hasQty: false,
          qty: 0,
          unit: '',
          rest: raw,
          label: raw,
          originalPrefix: '',
        };
      }

      const afterNum = match[2] ?? '';
      const unitMatch = afterNum.match(KNOWN_UNITS_RE);
      let unit = '';
      let rest = afterNum;

      if (unitMatch) {
        unit = unitMatch[1];
        rest = afterNum.slice(unitMatch[0].length).trimStart();
      }

      // Clean Neapolitan/Italian elision prefix for dropdown labels ("’e tartufo..." -> "tartufo...")
      const cleanLabel = rest
        .replace(/^[’']?e\s+/i, '')
        .replace(/^d[’']\s*/i, '')
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .trim();

      const originalPrefix = `${formatScaledQty(qty)}${unit ? ` ${unit}` : ''}`;

      return {
        index,
        raw,
        hasQty: true,
        qty,
        unit,
        rest,
        label: cleanLabel || rest || raw,
        originalPrefix,
      };
    });
}

export function formatScaledQty(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  let rounded: number;
  if (value >= 100) {
    rounded = Math.round(value);
  } else if (value >= 10) {
    rounded = Math.round(value * 10) / 10;
  } else if (value >= 1) {
    rounded = Math.round(value * 100) / 100;
  } else {
    rounded = Math.round(value * 100) / 100;
    if (rounded === 0) rounded = Math.round(value * 1000) / 1000;
  }
  return rounded.toLocaleString('it-IT', { maximumFractionDigits: 3 });
}

export function formatFactor(factor: number): string {
  if (!Number.isFinite(factor) || factor <= 0) return '×1';
  const rounded = factor >= 10 ? Math.round(factor * 10) / 10 : Math.round(factor * 100) / 100;
  return `×${rounded.toLocaleString('it-IT', { maximumFractionDigits: 2 })}`;
}

export function formatScaledIngredientLine(ing: ParsedIngredient, factor: number): string {
  if (!ing.hasQty) return ing.raw;
  const scaled = formatScaledQty(ing.qty * factor);
  const prefix = ing.unit ? `${scaled} ${ing.unit}` : scaled;
  return ing.rest ? `${prefix} ${ing.rest}` : prefix;
}
