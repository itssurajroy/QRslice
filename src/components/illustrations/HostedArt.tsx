import type { ComponentType } from "react";

/**
 * Original vector illustrations for hosted pages and printed QR examples.
 *
 * Every scene is drawn from plain shapes in the QRslice violet palette:
 * a restaurant menu standee, a table tent, a review standee, a UPI payment
 * standee, and a guest Wi-Fi card. The QR marks are decorative patterns
 * only - they do not encode a real destination.
 */

type ArtProps = {
  className?: string;
};

const INK = "#17142B";
const VIOLET = "#5738F5";
const VIOLET_DEEP = "#4328D9";
const VIOLET_SOFT = "#EEEAFE";
const VIOLET_LINE = "#DDD3FF";
const MUTED = "#6B6584";

const MODULE_ROWS = [
  "101010110",
  "010110101",
  "110101010",
  "001011101",
  "101100010",
  "010011101",
  "110101001",
  "001010110",
  "101101010",
] as const;

function isFinderCell(row: number, col: number) {
  return (row < 3 && col < 3) || (row < 3 && col > 5) || (row > 5 && col < 3);
}

/** Decorative QR-style mark. It is an illustration, not a scannable code. */
function QrMark({ x, y, size }: { x: number; y: number; size: number }) {
  const pad = size * 0.09;
  const span = size - pad * 2;
  const cell = span / 9;
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect x={fx} y={fy} width={cell * 3} height={cell * 3} rx={cell * 0.55} fill={INK} />
      <rect
        x={fx + cell * 0.55}
        y={fy + cell * 0.55}
        width={cell * 1.9}
        height={cell * 1.9}
        rx={cell * 0.4}
        fill="#FFFFFF"
      />
      <rect
        x={fx + cell * 1.02}
        y={fy + cell * 1.02}
        width={cell * 0.96}
        height={cell * 0.96}
        rx={cell * 0.28}
        fill={VIOLET_DEEP}
      />
    </g>
  );

  return (
    <g aria-hidden="true">
      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        rx={size * 0.09}
        fill="#FFFFFF"
        stroke={VIOLET_LINE}
      />
      {MODULE_ROWS.flatMap((row, r) =>
        row.split("").map((bit, c) => {
          if (bit !== "1" || isFinderCell(r, c)) return null;
          return (
            <rect
              key={`${r}-${c}`}
              x={x + pad + c * cell + cell * 0.09}
              y={y + pad + r * cell + cell * 0.09}
              width={cell * 0.82}
              height={cell * 0.82}
              rx={cell * 0.18}
              fill={INK}
            />
          );
        }),
      )}
      {finder(x + pad, y + pad)}
      {finder(x + pad + cell * 6, y + pad)}
      {finder(x + pad, y + pad + cell * 6)}
    </g>
  );
}

function SceneBackdrop() {
  return (
    <g aria-hidden="true">
      <rect x="4" y="4" width="312" height="232" rx="24" fill="#F4F1FF" />
      <circle cx="282" cy="34" r="42" fill={VIOLET_SOFT} />
      <circle cx="30" cy="202" r="34" fill={VIOLET_SOFT} />
      <ellipse cx="160" cy="208" rx="118" ry="14" fill="#E4DEFF" />
    </g>
  );
}

function StandeeBase({ x, width }: { x: number; width: number }) {
  return (
    <g aria-hidden="true">
      <rect x={x} y="196" width={width} height="10" rx="5" fill={VIOLET_DEEP} />
      <rect x={x + 8} y="190" width={width - 16} height="8" rx="4" fill={VIOLET_LINE} />
    </g>
  );
}

/** Restaurant counter standee beside a phone showing a hosted menu. */
export function MenuStandeeArt({ className = "h-auto w-full" }: ArtProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Illustration of a restaurant menu QR standee next to a phone showing a hosted menu"
      className={className}
    >
      <title>Restaurant menu QR standee and hosted menu on a phone</title>
      <SceneBackdrop />
      <g transform="rotate(-3 104 118)">
        <rect
          x="48"
          y="30"
          width="112"
          height="164"
          rx="16"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
        />
        <path d="M48 46a16 16 0 0 1 16-16h80a16 16 0 0 1 16 16v34H48Z" fill={VIOLET} />
        <text
          x="104"
          y="52"
          textAnchor="middle"
          fontSize="9"
          fontWeight="800"
          letterSpacing="2"
          fill="#DDD3FF"
        >
          OUR MENU
        </text>
        <text x="104" y="72" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFFFFF">
          Scan for Menu
        </text>
        <QrMark x={70} y={92} size={68} />
        <rect x="72" y="170" width="64" height="7" rx="3.5" fill={VIOLET_LINE} />
        <rect x="84" y="182" width="40" height="6" rx="3" fill={VIOLET_SOFT} />
      </g>
      <StandeeBase x={54} width={100} />
      <g transform="rotate(3 232 122)">
        <rect x="190" y="38" width="86" height="158" rx="18" fill={INK} />
        <rect x="197" y="48" width="72" height="138" rx="12" fill="#FFFFFF" />
        <rect x="218" y="42" width="30" height="5" rx="2.5" fill="#35304F" />
        <text x="207" y="68" fontSize="11" fontWeight="900" fill={INK}>
          Menu
        </text>
        <rect x="207" y="76" width="34" height="12" rx="6" fill={VIOLET} />
        <text x="224" y="85" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FFFFFF">
          MAINS
        </text>
        {[0, 1, 2].map((row) => (
          <g key={row}>
            <rect
              x="207"
              y={98 + row * 28}
              width="10"
              height="10"
              rx="3"
              fill="#FFFFFF"
              stroke="#15803D"
              strokeWidth="1.6"
            />
            <circle cx="212" cy={103 + row * 28} r="2.6" fill="#15803D" />
            <rect x="222" y={99 + row * 28} width="16" height="6" rx="3" fill="#D8D2F2" />
            <rect x="222" y={108 + row * 28} width="11" height="5" rx="2.5" fill={VIOLET_SOFT} />
            <text
              x="262"
              y={106 + row * 28}
              textAnchor="end"
              fontSize="8"
              fontWeight="800"
              fill={VIOLET_DEEP}
            >
              {row === 0 ? "\u20B9249" : row === 1 ? "\u20B9199" : "\u20B9299"}
            </text>
          </g>
        ))}
      </g>
      <circle cx="176" cy="198" r="17" fill="#FFFFFF" stroke={VIOLET_LINE} strokeWidth="2" />
      <circle cx="176" cy="198" r="9" fill="none" stroke={VIOLET_LINE} strokeWidth="2" />
    </svg>
  );
}

/** Folded table tent for a cafe or restaurant table. */
export function TableTentArt({ className = "h-auto w-full" }: ArtProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Illustration of a folded table tent with a QR code on a cafe table"
      className={className}
    >
      <title>QR table tent on a cafe table</title>
      <SceneBackdrop />
      <polygon points="196,52 246,84 246,196 196,196" fill="#DDD3FF" />
      <polygon
        points="84,196 104,52 196,52 196,196"
        fill="#FFFFFF"
        stroke={VIOLET_LINE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon points="101,78 104,52 196,52 196,78" fill={VIOLET} />
      <text
        x="150"
        y="70"
        textAnchor="middle"
        fontSize="10"
        fontWeight="900"
        letterSpacing="0.5"
        fill="#FFFFFF"
      >
        SCAN TO ORDER
      </text>
      <QrMark x={112} y={90} size={76} />
      <rect x="118" y="176" width="64" height="7" rx="3.5" fill={VIOLET_LINE} />
      <polygon points="84,196 246,196 262,210 68,210" fill={VIOLET_DEEP} opacity="0.16" />
      <g aria-hidden="true">
        <path
          d="M42 176h34l-4 24H46Z"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M76 182h7a8 8 0 0 1 0 16h-8" fill="none" stroke={VIOLET_LINE} strokeWidth="3" />
        <path
          d="M52 164c0-6 6-6 6-12M64 164c0-6 6-6 6-12"
          fill="none"
          stroke={MUTED}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <ellipse cx="59" cy="205" rx="26" ry="5" fill="#E4DEFF" />
      </g>
      <circle cx="272" cy="188" r="18" fill="#FFFFFF" stroke={VIOLET_LINE} strokeWidth="2" />
      <circle cx="272" cy="188" r="10" fill="none" stroke={VIOLET_LINE} strokeWidth="2" />
    </svg>
  );
}

function RatingStars({ x, y }: { x: number; y: number }) {
  const star = "0,-10 2.9,-4 9.5,-3.1 4.7,1.5 5.9,8.1 0,4.5 -5.9,8.1 -4.7,1.5 -9.5,-3.1 -2.9,-4";
  return (
    <g aria-hidden="true" fill="#F59E0B">
      {[0, 1, 2, 3, 4].map((index) => (
        <polygon
          key={index}
          points={star}
          transform={`translate(${x + index * 24} ${y}) scale(0.82)`}
        />
      ))}
    </g>
  );
}

/** Counter standee that asks happy customers for a review. */
export function ReviewStandeeArt({ className = "h-auto w-full" }: ArtProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Illustration of a counter standee with five stars and a QR code for customer reviews"
      className={className}
    >
      <title>Review QR standee for a shop counter</title>
      <SceneBackdrop />
      <rect
        x="92"
        y="26"
        width="136"
        height="168"
        rx="18"
        fill="#FFFFFF"
        stroke={VIOLET_LINE}
        strokeWidth="2"
      />
      <path d="M92 44a18 18 0 0 1 18-18h100a18 18 0 0 1 18 18v30H92Z" fill={VIOLET} />
      <text
        x="160"
        y="48"
        textAnchor="middle"
        fontSize="9"
        fontWeight="800"
        letterSpacing="2"
        fill="#DDD3FF"
      >
        YOUR FEEDBACK
      </text>
      <text x="160" y="67" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFFFFF">
        Review Us
      </text>
      <RatingStars x={112} y={92} />
      <QrMark x={124} y={108} size={72} />
      <StandeeBase x={102} width={116} />
      <g aria-hidden="true">
        <rect
          x="34"
          y="74"
          width="58"
          height="42"
          rx="14"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
        />
        <polygon
          points="72,116 82,116 76,130"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="46" y="86" width="34" height="6" rx="3" fill={VIOLET_LINE} />
        <rect x="46" y="97" width="24" height="6" rx="3" fill={VIOLET_SOFT} />
        <rect
          x="232"
          y="118"
          width="54"
          height="38"
          rx="13"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
        />
        <polygon
          points="244,156 254,156 248,169"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="247" cy="137" r="5" fill={VIOLET} />
        <rect x="258" y="133" width="18" height="6" rx="3" fill={VIOLET_LINE} />
      </g>
    </svg>
  );
}

/** UPI payment standee beside a phone payment confirmation. */
export function UpiStandeeArt({ className = "h-auto w-full" }: ArtProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Illustration of a UPI payment QR standee beside a phone showing a payment confirmation"
      className={className}
    >
      <title>UPI payment QR standee</title>
      <SceneBackdrop />
      <rect
        x="52"
        y="28"
        width="124"
        height="166"
        rx="18"
        fill="#FFFFFF"
        stroke={VIOLET_LINE}
        strokeWidth="2"
      />
      <circle cx="114" cy="58" r="19" fill={VIOLET} />
      <text x="114" y="66" textAnchor="middle" fontSize="20" fontWeight="900" fill="#FFFFFF">
        {"\u20B9"}
      </text>
      <text x="114" y="92" textAnchor="middle" fontSize="14" fontWeight="900" fill={INK}>
        Scan to Pay
      </text>
      <text
        x="114"
        y="106"
        textAnchor="middle"
        fontSize="8"
        fontWeight="700"
        letterSpacing="1"
        fill={MUTED}
      >
        ANY UPI APP
      </text>
      <QrMark x={78} y={114} size={72} />
      <StandeeBase x={60} width={108} />
      <g transform="rotate(3 238 124)">
        <rect x="198" y="44" width="80" height="150" rx="18" fill={INK} />
        <rect x="205" y="54" width="66" height="130" rx="12" fill="#FFFFFF" />
        <circle cx="238" cy="92" r="20" fill="#DCFCE7" />
        <path
          d="M228 92l7 7 14-15"
          fill="none"
          stroke="#15803D"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="218" y="122" width="40" height="7" rx="3.5" fill="#D8D2F2" />
        <rect x="226" y="136" width="24" height="6" rx="3" fill={VIOLET_SOFT} />
        <rect x="214" y="154" width="48" height="18" rx="9" fill={VIOLET} />
        <text x="238" y="166" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">
          PAID
        </text>
      </g>
    </svg>
  );
}

/** Guest Wi-Fi card for a cafe table, stay, or reception desk. */
export function WifiCardArt({ className = "h-auto w-full" }: ArtProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      role="img"
      aria-label="Illustration of a guest Wi-Fi card with a QR code and network details"
      className={className}
    >
      <title>Guest Wi-Fi QR card</title>
      <SceneBackdrop />
      <g transform="rotate(-2 160 122)">
        <rect
          x="42"
          y="52"
          width="236"
          height="140"
          rx="20"
          fill="#FFFFFF"
          stroke={VIOLET_LINE}
          strokeWidth="2"
        />
        <path d="M42 72a20 20 0 0 1 20-20h196a20 20 0 0 1 20 20v18H42Z" fill={VIOLET} />
        <g fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
          <path d="M62 74a22 22 0 0 1 30 0" />
          <path d="M69 81a13 13 0 0 1 16 0" />
        </g>
        <circle cx="77" cy="87" r="3.5" fill="#FFFFFF" />
        <text x="104" y="82" fontSize="15" fontWeight="900" fill="#FFFFFF">
          Guest Wi-Fi
        </text>
        <text x="58" y="116" fontSize="8" fontWeight="800" letterSpacing="1.5" fill={MUTED}>
          NETWORK
        </text>
        <rect x="58" y="122" width="74" height="9" rx="4.5" fill="#D8D2F2" />
        <text x="58" y="150" fontSize="8" fontWeight="800" letterSpacing="1.5" fill={MUTED}>
          PASSWORD
        </text>
        <g fill={INK} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((dot) => (
            <circle key={dot} cx={63 + dot * 13} cy="164" r="3.2" />
          ))}
        </g>
        <text x="58" y="184" fontSize="9" fontWeight="700" fill={MUTED}>
          Scan to join, no typing
        </text>
        <QrMark x={190} y={104} size={72} />
      </g>
      <g aria-hidden="true">
        <rect x="238" y="192" width="44" height="12" rx="6" fill={INK} />
        <circle cx="248" cy="198" r="2.5" fill="#4ADE80" />
        <path d="M248 192l-8-24M272 192l8-24" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

type ShowcaseItem = {
  label: string;
  caption: string;
  Art: ComponentType<ArtProps>;
};

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    label: "Hosted menu",
    caption: "A menu standee opens your hosted menu page on the guest phone.",
    Art: MenuStandeeArt,
  },
  {
    label: "Table tent",
    caption: "A folded tent keeps the code visible on every table.",
    Art: TableTentArt,
  },
  {
    label: "Review standee",
    caption: "A counter standee sends happy customers to your review link.",
    Art: ReviewStandeeArt,
  },
  {
    label: "UPI standee",
    caption: "A payment standee takes UPI straight to your own ID.",
    Art: UpiStandeeArt,
  },
  {
    label: "Wi-Fi card",
    caption: "A guest card joins visitors to Wi-Fi without typing a password.",
    Art: WifiCardArt,
  },
];

/**
 * Example strip for pages with otherwise empty visual space, such as
 * pricing and help. Callers place it inside their own page container.
 */
export function HostedArtShowcase({
  title,
  description,
  className = "",
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={`rounded-3xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-7 ${className}`}
    >
      <h2 className="text-2xl font-extrabold tracking-tight text-[#17142B]">{title}</h2>
      {description ? (
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4B4566]">{description}</p>
      ) : null}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {SHOWCASE_ITEMS.map(({ label, caption, Art }) => (
          <figure
            key={label}
            className="overflow-hidden rounded-2xl border border-[#E4DEFF] bg-[#FDFCFF]"
          >
            <Art className="block h-auto w-full" />
            <figcaption className="p-4">
              <span className="block text-sm font-extrabold text-[#17142B]">{label}</span>
              <span className="mt-1 block text-xs leading-relaxed text-[#4B4566]">{caption}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-4 text-xs font-medium text-[#6B6584]">
        Illustrations are examples. Your printed code uses your own link, UPI ID, or network
        details.
      </p>
    </section>
  );
}
