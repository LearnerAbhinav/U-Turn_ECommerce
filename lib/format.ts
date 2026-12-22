import { siteConfig } from "@/config/site";

const inrWholeFormatter = new Intl.NumberFormat(siteConfig.commerce.locale, {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat(siteConfig.commerce.locale, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats a numeric or string INR amount in Indian numbering format:
 * e.g. 1299 -> "Rs 1,299", 1299.5 -> "Rs 1,299.50".
 */
export function formatInr(amount: number | string | null | undefined): string {
  const numeric = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  if (numeric === null || numeric === undefined || Number.isNaN(numeric)) {
    return `${siteConfig.commerce.currencyPrefix} 0`;
  }
  const hasFraction = Math.abs(numeric % 1) > 0.001;
  const formatted = hasFraction
    ? inrDecimalFormatter.format(numeric)
    : inrWholeFormatter.format(numeric);
  return `${siteConfig.commerce.currencyPrefix} ${formatted}`;
}

/**
 * Converts WooCommerce Store API minor-unit integer strings (e.g. "129900" with minor_unit 2)
 * into rupees.
 */
export function minorUnitsToRupees(
  minorAmount: string | number | null | undefined,
  minorUnit = 2
): number {
  const numeric =
    typeof minorAmount === "string" ? Number.parseFloat(minorAmount) : minorAmount;
  if (numeric === null || numeric === undefined || Number.isNaN(numeric)) {
    return 0;
  }
  return numeric / Math.pow(10, minorUnit);
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C",
  hellip: "\u2026",
};

/**
 * Decodes common HTML named and numeric character entities (e.g. &#8211; -> –).
 */
export function decodeHtmlEntities(text: string | null | undefined): string {
  if (!text) return "";
  return text.replace(
    /&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g,
    (match, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const code = Number.parseInt(entity.slice(2), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      if (entity.startsWith("#")) {
        const code = Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    }
  );
}

/**
 * Decodes HTML entities and strips tags cleanly for safe plain-text excerpts.
 */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Removes executable tags and inline event handlers from WooCommerce HTML descriptions.
 */
export function sanitizeWooHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}
