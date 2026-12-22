/**
 * Illustrated pantry pack (pouch, bottle, jar, sack, gift box).
 * Used where real product or category photography is not available yet.
 * Pure SVG: no client JS, scales crisply, safe for server components.
 */

export type PackKind = "pouch" | "bottle" | "jar" | "sack" | "box";

const CATEGORY_KIND: Record<string, PackKind> = {
  "chakki-atta": "pouch",
  "cold-pressed-oil": "bottle",
  "a2-ghee": "jar",
  "dal-pulses": "sack",
  spices: "pouch",
  "gur-khand": "sack",
  millets: "sack",
  rice: "pouch",
  "pickles-papad": "jar",
  "snacks-cookies": "pouch",
  gifts: "box",
  handicraft: "box",
};

/** Picks a pack shape from a category slug or name. Falls back to a pouch. */
export function packKindFor(slugOrName?: string | null): PackKind {
  if (!slugOrName) return "pouch";
  const key = slugOrName.toLowerCase();
  if (CATEGORY_KIND[key]) return CATEGORY_KIND[key];
  if (/oil/.test(key)) return "bottle";
  if (/ghee|pickle|achar|honey/.test(key)) return "jar";
  if (/dal|pulse|gur|jaggery|millet|khand/.test(key)) return "sack";
  if (/gift|handicraft|hamper/.test(key)) return "box";
  return "pouch";
}

const GENERIC = new Set(["wood", "cold", "pressed", "simply", "homemade", "pure", "desi", "the", "fresh"]);

/** Short pack label from a product name: "Wood Cold Pressed Mustard Oil" -> "Mustard Oil". */
export function packLabel(name: string): string {
  const head = name.split(/[–—-]/)[0].trim();
  const words = head.split(/\s+/).filter((w) => !GENERIC.has(w.toLowerCase()) && !/^\d/.test(w));
  return (words.length ? words : head.split(/\s+/)).slice(0, 2).join(" ");
}

interface PantryPackProps {
  kind?: PackKind;
  label?: string;
  className?: string;
  /** Adds a soft contact shadow under the pack. */
  shadow?: boolean;
}

export function PantryPack({ kind = "pouch", label, className, shadow = true }: PantryPackProps) {
  const short = label ? (label.length > 16 ? `${label.slice(0, 15)}…` : label) : "";
  const labelBox =
    kind === "bottle"
      ? { x: 58, y: 150, w: 84, h: 70 }
      : kind === "jar"
        ? { x: 36, y: 140, w: 128, h: 80 }
        : kind === "box"
          ? null
          : { x: 36, y: 110, w: 128, h: 80 };

  return (
    <svg
      viewBox="0 0 200 280"
      className={className}
      role="img"
      aria-label={label ? `${label} pack illustration` : "Pantry pack illustration"}
    >
      {shadow && <ellipse cx="102" cy="262" rx="86" ry="10" fill="#2B2118" opacity="0.18" />}
      {kind === "pouch" && (
        <g>
          <path d="M28 18 L172 18 L186 246 Q100 258 14 246 Z" fill="#C9A06A" />
          <path d="M28 18 L172 18 L173 40 L27 40 Z" fill="#9C7442" />
          <path d="M14 246 Q100 258 186 246 L184 222 Q100 232 16 222 Z" fill="#B48B57" />
          <path d="M40 50 L50 236" stroke="#E2C394" strokeWidth="3" strokeOpacity="0.6" />
        </g>
      )}
      {kind === "bottle" && (
        <g>
          <rect x="80" y="0" width="40" height="26" rx="4" fill="#1F3D2B" />
          <path
            d="M84 26 L116 26 L118 58 Q150 72 150 104 L150 238 Q150 252 136 252 L64 252 Q50 252 50 238 L50 104 Q50 72 82 58 Z"
            fill="#C98A1E"
            fillOpacity="0.92"
          />
          <path d="M60 110 L60 236" stroke="#F4D58C" strokeWidth="5" strokeOpacity="0.55" strokeLinecap="round" />
        </g>
      )}
      {kind === "jar" && (
        <g>
          <rect x="38" y="60" width="124" height="34" rx="8" fill="#1F3D2B" />
          <path d="M34 98 L166 98 Q178 98 178 112 L178 236 Q178 252 162 252 L38 252 Q22 252 22 236 L22 112 Q22 98 34 98 Z" fill="#E7B84A" />
          <path d="M36 118 L36 232" stroke="#FFF1C2" strokeWidth="6" strokeOpacity="0.6" strokeLinecap="round" />
        </g>
      )}
      {kind === "sack" && (
        <g>
          <path d="M40 40 Q100 20 160 40 L180 236 Q100 262 20 236 Z" fill="#D8C29A" />
          <path d="M40 40 Q100 60 160 40" stroke="#9C7442" strokeWidth="5" fill="none" />
          <path d="M60 30 Q100 0 140 30" stroke="#9C7442" strokeWidth="4" fill="none" />
        </g>
      )}
      {kind === "box" && (
        <g>
          <rect x="18" y="96" width="164" height="156" rx="6" fill="#B65A34" />
          <rect x="18" y="80" width="164" height="30" rx="5" fill="#9A4528" />
          <rect x="92" y="80" width="16" height="172" fill="#D9A21B" />
          <path d="M100 80 C70 40 50 70 100 80 C150 70 130 40 100 80 Z" fill="#D9A21B" />
        </g>
      )}
      {labelBox && (
        <g>
          <rect x={labelBox.x} y={labelBox.y} width={labelBox.w} height={labelBox.h} rx="6" fill="#FFFDF8" />
          <text
            x={labelBox.x + labelBox.w / 2}
            y={labelBox.y + 16}
            textAnchor="middle"
            fontSize="8"
            fontFamily="var(--font-inter), sans-serif"
            fill="#665748"
          >
            U-Turn4Nature
          </text>
          {short && (
            <text
              x={labelBox.x + labelBox.w / 2}
              y={labelBox.y + labelBox.h / 2 + 10}
              textAnchor="middle"
              fontSize={kind === "bottle" ? 11 : 14}
              fontWeight="600"
              fontFamily="var(--font-fraunces), Georgia, serif"
              fill="#1F3D2B"
            >
              {short}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}
