/**
 * Forgiving product search: understands spelling mistakes ("ataa", "musterd"),
 * Hindi / Hinglish words ("sarson ka tel", "haldi", "gud") and partial words
 * ("gh" → ghee). Works on a list already in memory, so it is instant.
 */

/** Hindi / Hinglish / common words → the words used in product names. */
const SYNONYMS: Record<string, string[]> = {
  aata: ["atta"], ata: ["atta"], flour: ["atta"], gehu: ["wheat"], gehun: ["wheat"], gahu: ["wheat"],
  tel: ["oil"], tail: ["oil"], sarso: ["mustard"], sarson: ["mustard"], sarsoon: ["mustard"], sarsun: ["mustard"],
  til: ["sesame"], nariyal: ["coconut"], mungfali: ["groundnut", "peanut"], moongfali: ["groundnut", "peanut"],
  ghi: ["ghee"], desi: ["desi"],
  haldi: ["turmeric", "haldi"], mirch: ["chilli", "chilly", "mirch"], mirchi: ["chilli", "chilly"],
  dhaniya: ["coriander"], jeera: ["cumin", "jeera"], jira: ["cumin", "jeera"], masala: ["masala", "spice"],
  gud: ["jaggery", "gur"], gur: ["jaggery", "gur"], gurh: ["jaggery", "gur"], shakkar: ["sugar", "khand"], cheeni: ["sugar"],
  khand: ["khand", "sugar"], shahad: ["honey"], shehad: ["honey"], madhu: ["honey"],
  dal: ["dal", "daal", "pulses"], daal: ["dal", "daal"], dhal: ["dal"], arhar: ["arhar", "toor", "tur"], toor: ["toor", "arhar", "tur"],
  chana: ["chana", "gram"], channa: ["chana"], moong: ["moong", "mung"], masoor: ["masoor", "lentil"], urad: ["urad"],
  rajma: ["rajma", "kidney"], besan: ["besan", "gram flour"],
  chawal: ["rice"], chaval: ["rice"], basmati: ["basmati"],
  bajra: ["bajra", "pearl millet"], jowar: ["jowar", "sorghum"], ragi: ["ragi", "finger millet"], jau: ["barley", "jau"],
  achar: ["pickle", "achar"], achaar: ["pickle", "achar"], aachar: ["pickle"], papad: ["papad"],
  namak: ["salt"], namkeen: ["namkeen", "snack"], makhana: ["makhana", "fox nut"], amla: ["amla"], aam: ["mango"],
  methi: ["methi", "fenugreek"], ajwain: ["ajwain", "carom"], kalonji: ["kalonji", "nigella"], saunf: ["saunf", "fennel"],
};

const STOP = new Set(["ka", "ki", "ke", "the", "and", "of", "for", "with", "simply", "homemade", "pure", "natural", "premium"]);

/** Lower-case, strip punctuation, and fold common Hinglish spelling variants. */
function fold(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/aa+/g, "a")
    .replace(/ee+/g, "i")
    .replace(/oo+/g, "u")
    .replace(/([bcdfgjkptv])h/g, "$1") // dh→d, kh→k, ph→p ...
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/(.)\1+/g, "$1"); // double letters
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0 && !STOP.has(t));
}

/** Damerau–Levenshtein distance (with a cut-off for speed). */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/** How well one search word matches one word of the product (0 = no match, 1 = perfect). */
function wordScore(q: string, w: string): number {
  if (q === w) return 1;
  if (w.startsWith(q) && q.length >= 2) return 0.9;
  const fq = fold(q);
  const fw = fold(w);
  if (fq === fw) return 0.95;
  if (fw.startsWith(fq) && fq.length >= 2) return 0.85;
  if (fq.length >= 4 && fw.includes(fq)) return 0.7;
  // Typos usually keep the first letter; allow fewer edits when it differs.
  const sameStart = fq[0] === fw[0];
  const max = fq.length <= 4 ? (sameStart ? 1 : 0) : fq.length <= 7 ? (sameStart ? 2 : 1) : sameStart ? 3 : 2;
  if (max === 0) return 0;
  const dist = distance(fq, fw, max);
  if (dist <= max) return 0.8 - (dist / (max + 1)) * 0.35;
  return 0;
}

export interface Searchable {
  name: string;
  categories?: { name: string }[];
  sku?: string | null;
}

/** Score one product against a query (higher is better, 0 = not a match). */
export function scoreProduct(query: string, product: Searchable): number {
  const qTokens = tokens(query);
  if (qTokens.length === 0) return 0;
  const nameWords = tokens(product.name);
  const catWords = (product.categories ?? []).flatMap((c) => tokens(c.name));
  if (product.sku && query.trim().toLowerCase() === product.sku.toLowerCase()) return 10;

  let total = 0;
  let matched = 0;
  for (const q of qTokens) {
    const variants = [q, ...(SYNONYMS[q] ?? SYNONYMS[fold(q)] ?? [])].flatMap((v) => v.split(" "));
    let best = 0;
    for (const v of variants) {
      for (const w of nameWords) best = Math.max(best, wordScore(v, w));
      for (const w of catWords) best = Math.max(best, wordScore(v, w) * 0.75);
    }
    if (best > 0) matched++;
    total += best;
  }
  // Every word should match something; one miss in a long query is allowed.
  const needed = qTokens.length <= 2 ? qTokens.length : qTokens.length - 1;
  if (matched < needed) return 0;
  const phraseBonus = product.name.toLowerCase().includes(query.trim().toLowerCase()) ? 0.5 : 0;
  return total / qTokens.length + phraseBonus;
}

/** Products ranked by how well they match the query. */
export function fuzzySearch<T extends Searchable>(query: string, products: T[], limit = 50): T[] {
  const ranked = products
    .map((p) => ({ p, s: scoreProduct(query, p) }))
    .filter((x) => x.s >= 0.45)
    .sort((a, b) => b.s - a.s);
  // Drop weak matches when there are much better ones.
  const top = ranked[0]?.s ?? 0;
  return ranked
    .filter((x) => x.s >= top * 0.6)
    .slice(0, limit)
    .map((x) => x.p);
}
