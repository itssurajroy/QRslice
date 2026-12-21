import { useId, type ReactNode } from "react";

// Original inline vector illustrations for marketing sections.
// Drawn in code for QRslice: glossy violet shapes, soft shadows and
// glass highlights. No external assets, no network requests, and no
// decorative sparkle motifs. Decorative by default (aria-hidden);
// pass a label only when the artwork itself carries information that
// the surrounding copy does not already provide.

export type SectionArtKind =
  | "qr-standee"
  | "menu-phone"
  | "analytics"
  | "link-bio"
  | "upi-payment"
  | "review-stars"
  | "media-kit";

type SectionArtProps = {
  kind: SectionArtKind;
  className?: string;
  label?: string;
};

const INK = "#17142B";
const VIOLET = "#5738F5";
const VIOLET_DEEP = "#4328D9";
const LAVENDER = "#EEEAFE";
const LILAC = "#C9BFFF";
const MUTED = "#8B84B8";

// Deterministic QR-style module pattern (decorative, not a real code).
const QR_MODULES: Array<[number, number]> = [
  [3, 0],
  [5, 0],
  [0, 3],
  [2, 3],
  [4, 3],
  [6, 3],
  [1, 4],
  [3, 4],
  [5, 4],
  [0, 5],
  [4, 5],
  [6, 5],
  [2, 6],
  [3, 6],
  [5, 6],
  [6, 6],
  [1, 1],
  [4, 1],
  [6, 1],
  [0, 2],
  [3, 2],
  [5, 2],
];

function QrPattern({ x, y, cell }: { x: number; y: number; cell: number }) {
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect
        x={x + fx * cell}
        y={y + fy * cell}
        width={cell * 3}
        height={cell * 3}
        rx={cell * 0.7}
        fill={INK}
      />
      <rect
        x={x + (fx + 0.55) * cell}
        y={y + (fy + 0.55) * cell}
        width={cell * 1.9}
        height={cell * 1.9}
        rx={cell * 0.5}
        fill="#FFFFFF"
      />
      <rect
        x={x + (fx + 1) * cell}
        y={y + (fy + 1) * cell}
        width={cell}
        height={cell}
        rx={cell * 0.3}
        fill={VIOLET_DEEP}
      />
    </g>
  );
  return (
    <g aria-hidden="true">
      {QR_MODULES.map(([mx, my]) => (
        <rect
          key={`${mx}-${my}`}
          x={x + mx * cell}
          y={y + my * cell}
          width={cell * 0.82}
          height={cell * 0.82}
          rx={cell * 0.22}
          fill={INK}
          opacity={0.88}
        />
      ))}
      {finder(0, 0)}
      {finder(4, 0)}
      {finder(0, 4)}
    </g>
  );
}

function PhoneShell({
  x,
  y,
  w,
  h,
  uid,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  uid: string;
  children: ReactNode;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={22} fill={INK} />
      <rect
        x={x + 5}
        y={y + 5}
        width={w - 10}
        height={h - 10}
        rx={18}
        fill={`url(#${uid}-screen)`}
      />
      <rect
        x={x + w / 2 - 16}
        y={y + 10}
        width={32}
        height={7}
        rx={3.5}
        fill={INK}
        opacity={0.85}
      />
      {children}
      <ellipse
        cx={x + w * 0.3}
        cy={y + h * 0.22}
        rx={w * 0.42}
        ry={h * 0.3}
        fill="#FFFFFF"
        opacity={0.16}
        transform={`rotate(-18 ${x + w * 0.3} ${y + h * 0.22})`}
      />
    </g>
  );
}

function Pill({
  x,
  y,
  w,
  fill,
  bar,
}: {
  x: number;
  y: number;
  w: number;
  fill: string;
  bar: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={17} rx={8.5} fill={fill} />
      <circle cx={x + 12} cy={y + 8.5} r={4} fill={bar} opacity={0.9} />
      <rect x={x + 21} y={y + 5.5} width={w - 38} height={6} rx={3} fill={bar} opacity={0.55} />
    </g>
  );
}

function Star({ cx, cy, r, fill }: { cx: number; cy: number; r: number; fill: string }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
  return (
    <polygon points={points} fill={fill} stroke="#D97706" strokeWidth={1} strokeLinejoin="round" />
  );
}

function Artwork({ kind, uid }: { kind: SectionArtKind; uid: string }) {
  const violet = `url(#${uid}-violet)`;
  const soft = `url(#${uid}-soft)`;

  if (kind === "qr-standee") {
    return (
      <g>
        <ellipse cx={160} cy={178} rx={118} ry={13} fill={VIOLET} opacity={0.14} />
        <rect x={34} y={160} width={252} height={10} rx={5} fill={LILAC} opacity={0.65} />
        {/* Standee card on a counter base */}
        <path
          d="M96 164 L112 34 Q113 24 124 24 L196 24 Q207 24 208 34 L224 164 Z"
          fill="#FFFFFF"
          stroke="#E4DEFF"
          strokeWidth={2}
        />
        <path d="M112 34 Q113 24 124 24 L196 24 Q207 24 208 34 L211 62 L109 62 Z" fill={violet} />
        <rect x={138} y={38} width={44} height={9} rx={4.5} fill="#FFFFFF" opacity={0.92} />
        <rect x={122} y={72} width={76} height={76} rx={14} fill={LAVENDER} />
        <QrPattern x={132} y={82} cell={8} />
        <rect x={134} y={156} width={52} height={0} fill="none" />
        <path
          d="M84 164 L236 164 L248 178 Q249 184 242 184 L78 184 Q71 184 72 178 Z"
          fill={violet}
        />
        <ellipse
          cx={138}
          cy={58}
          rx={52}
          ry={70}
          fill="#FFFFFF"
          opacity={0.18}
          transform="rotate(-14 138 58)"
        />
        {/* Scanning phone, offset to the side */}
        <g transform="rotate(8 262 104)">
          <PhoneShell x={232} y={48} w={60} h={112} uid={uid}>
            <rect x={243} y={76} width={38} height={38} rx={8} fill="#FFFFFF" opacity={0.9} />
            <QrPattern x={248} y={81} cell={4} />
            <rect x={246} y={126} width={32} height={7} rx={3.5} fill={VIOLET} opacity={0.75} />
            <rect x={252} y={138} width={20} height={6} rx={3} fill={MUTED} opacity={0.7} />
          </PhoneShell>
        </g>
        <circle cx={58} cy={66} r={17} fill={soft} />
        <path
          d="M50 66 l6 6 l11 -12"
          fill="none"
          stroke={VIOLET_DEEP}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (kind === "menu-phone") {
    return (
      <g>
        <ellipse cx={160} cy={180} rx={112} ry={12} fill={VIOLET} opacity={0.14} />
        <PhoneShell x={104} y={14} w={112} h={172} uid={uid}>
          <rect x={122} y={34} width={52} height={10} rx={5} fill={INK} opacity={0.85} />
          <rect x={122} y={49} width={34} height={7} rx={3.5} fill={MUTED} opacity={0.75} />
          {[0, 1, 2].map((row) => (
            <g key={row}>
              <rect
                x={120}
                y={66 + row * 36}
                width={80}
                height={29}
                rx={10}
                fill="#FFFFFF"
                stroke="#E4DEFF"
              />
              <circle cx={134} cy={80.5 + row * 36} r={8} fill={row === 1 ? "#FDE68A" : LAVENDER} />
              <rect
                x={147}
                y={74 + row * 36}
                width={30}
                height={6}
                rx={3}
                fill={INK}
                opacity={0.72}
              />
              <rect
                x={147}
                y={84 + row * 36}
                width={20}
                height={5}
                rx={2.5}
                fill={MUTED}
                opacity={0.75}
              />
              <rect x={180} y={76 + row * 36} width={15} height={10} rx={5} fill={violet} />
              <rect
                x={126}
                y={70 + row * 36}
                width={7}
                height={7}
                rx={2}
                fill="none"
                stroke="#16A34A"
                strokeWidth={1.4}
              />
              <circle cx={129.5} cy={73.5 + row * 36} r={1.8} fill="#16A34A" />
            </g>
          ))}
        </PhoneShell>
        {/* Serving cloche beside the phone */}
        <g>
          <path d="M28 142 a34 30 0 0 1 68 0 Z" fill={violet} />
          <ellipse
            cx={48}
            cy={122}
            rx={20}
            ry={12}
            fill="#FFFFFF"
            opacity={0.28}
            transform="rotate(-18 48 122)"
          />
          <circle cx={62} cy={108} r={5} fill={VIOLET_DEEP} />
          <rect x={20} y={142} width={84} height={8} rx={4} fill={INK} opacity={0.82} />
        </g>
        <g>
          <rect
            x={230}
            y={58}
            width={62}
            height={76}
            rx={14}
            fill="#FFFFFF"
            stroke="#E4DEFF"
            strokeWidth={2}
          />
          <rect x={230} y={58} width={62} height={18} rx={9} fill={violet} />
          <QrPattern x={242} y={84} cell={5.4} />
          <rect x={244} y={150} width={34} height={14} rx={7} fill={LAVENDER} />
          <rect x={252} y={154.5} width={18} height={5} rx={2.5} fill={VIOLET_DEEP} opacity={0.8} />
        </g>
      </g>
    );
  }

  if (kind === "analytics") {
    const bars = [34, 52, 44, 70, 62, 92];
    return (
      <g>
        <ellipse cx={160} cy={180} rx={120} ry={12} fill={VIOLET} opacity={0.14} />
        <rect
          x={38}
          y={26}
          width={244}
          height={148}
          rx={22}
          fill="#FFFFFF"
          stroke="#E4DEFF"
          strokeWidth={2}
        />
        <rect x={38} y={26} width={244} height={34} rx={17} fill={soft} />
        <circle cx={60} cy={43} r={5} fill={VIOLET} />
        <circle cx={78} cy={43} r={5} fill={LILAC} />
        <circle cx={96} cy={43} r={5} fill="#DDD3FF" />
        <rect x={196} y={36} width={64} height={14} rx={7} fill="#FFFFFF" opacity={0.9} />
        <rect x={206} y={40.5} width={34} height={5} rx={2.5} fill={VIOLET_DEEP} opacity={0.75} />
        {bars.map((height, i) => (
          <rect
            key={i}
            x={62 + i * 34}
            y={154 - height}
            width={20}
            height={height}
            rx={7}
            fill={i === bars.length - 1 ? violet : LILAC}
            opacity={i === bars.length - 1 ? 1 : 0.72}
          />
        ))}
        <polyline
          points="72,116 106,98 140,108 174,82 208,90 242,58"
          fill="none"
          stroke={VIOLET_DEEP}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {[
          [72, 116],
          [140, 108],
          [208, 90],
          [242, 58],
        ].map(([cx, cy]) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r={6}
            fill="#FFFFFF"
            stroke={VIOLET_DEEP}
            strokeWidth={4}
          />
        ))}
        <ellipse
          cx={108}
          cy={66}
          rx={74}
          ry={34}
          fill="#FFFFFF"
          opacity={0.22}
          transform="rotate(-12 108 66)"
        />
      </g>
    );
  }

  if (kind === "link-bio") {
    return (
      <g>
        <ellipse cx={160} cy={180} rx={112} ry={12} fill={VIOLET} opacity={0.14} />
        <PhoneShell x={106} y={12} w={108} h={174} uid={uid}>
          <circle cx={160} cy={48} r={17} fill={violet} />
          <circle cx={160} cy={43} r={6.5} fill="#FFFFFF" opacity={0.95} />
          <path d="M148 60 a12 9 0 0 1 24 0 Z" fill="#FFFFFF" opacity={0.95} />
          <rect x={138} y={71} width={44} height={8} rx={4} fill={INK} opacity={0.82} />
          <rect x={147} y={83} width={26} height={6} rx={3} fill={MUTED} opacity={0.8} />
          <Pill x={124} y={98} w={72} fill={violet} bar="#FFFFFF" />
          <Pill x={124} y={121} w={72} fill="#FFFFFF" bar={VIOLET_DEEP} />
          <Pill x={124} y={144} w={72} fill="#FFFFFF" bar={VIOLET_DEEP} />
        </PhoneShell>
        <g transform="rotate(-7 62 78)">
          <rect
            x={24}
            y={56}
            width={76}
            height={44}
            rx={14}
            fill="#FFFFFF"
            stroke="#E4DEFF"
            strokeWidth={2}
          />
          <circle cx={43} cy={78} r={11} fill={LAVENDER} />
          <path d="M39 72 l12 6 l-12 6 Z" fill={VIOLET_DEEP} />
          <rect x={60} y={68} width={28} height={6} rx={3} fill={INK} opacity={0.7} />
          <rect x={60} y={79} width={20} height={5} rx={2.5} fill={MUTED} opacity={0.8} />
        </g>
        <g transform="rotate(7 258 122)">
          <rect
            x={220}
            y={98}
            width={76}
            height={50}
            rx={14}
            fill="#FFFFFF"
            stroke="#E4DEFF"
            strokeWidth={2}
          />
          <QrPattern x={232} y={108} cell={4.4} />
          <rect x={268} y={112} width={18} height={6} rx={3} fill={INK} opacity={0.7} />
          <rect x={268} y={123} width={13} height={5} rx={2.5} fill={MUTED} opacity={0.8} />
        </g>
        <circle cx={258} cy={52} r={18} fill={violet} />
        <text x={258} y={59} textAnchor="middle" fontSize={19} fontWeight={800} fill="#FFFFFF">
          ₹
        </text>
      </g>
    );
  }

  if (kind === "upi-payment") {
    return (
      <g>
        <ellipse cx={160} cy={180} rx={112} ry={12} fill={VIOLET} opacity={0.14} />
        <PhoneShell x={104} y={14} w={112} h={172} uid={uid}>
          <circle cx={160} cy={66} r={27} fill={violet} />
          <ellipse
            cx={149}
            cy={52}
            rx={17}
            ry={10}
            fill="#FFFFFF"
            opacity={0.3}
            transform="rotate(-20 149 52)"
          />
          <text x={160} y={76} textAnchor="middle" fontSize={30} fontWeight={800} fill="#FFFFFF">
            ₹
          </text>
          <rect x={132} y={104} width={56} height={10} rx={5} fill={INK} opacity={0.82} />
          <rect x={143} y={120} width={34} height={7} rx={3.5} fill={MUTED} opacity={0.8} />
          <rect x={124} y={140} width={72} height={26} rx={13} fill={violet} />
          <path
            d="M146 153 l7 7 l14 -15"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </PhoneShell>
        <g transform="rotate(-8 62 116)">
          <rect
            x={22}
            y={92}
            width={80}
            height={48}
            rx={15}
            fill="#FFFFFF"
            stroke="#E4DEFF"
            strokeWidth={2}
          />
          <circle cx={44} cy={116} r={13} fill="#DCFCE7" />
          <path
            d="M38 116 l5 5 l9 -10"
            fill="none"
            stroke="#16A34A"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x={63} y={106} width={27} height={6} rx={3} fill={INK} opacity={0.7} />
          <rect x={63} y={118} width={19} height={5} rx={2.5} fill={MUTED} opacity={0.8} />
        </g>
        <circle cx={256} cy={64} r={24} fill="#FDE68A" stroke="#F59E0B" strokeWidth={3} />
        <ellipse
          cx={247}
          cy={53}
          rx={12}
          ry={7}
          fill="#FFFFFF"
          opacity={0.45}
          transform="rotate(-20 247 53)"
        />
        <text x={256} y={73} textAnchor="middle" fontSize={24} fontWeight={800} fill="#92400E">
          ₹
        </text>
        <rect x={228} y={112} width={64} height={30} rx={15} fill={soft} />
        <rect x={242} y={123} width={36} height={7} rx={3.5} fill={VIOLET_DEEP} opacity={0.8} />
      </g>
    );
  }

  if (kind === "review-stars") {
    return (
      <g>
        <ellipse cx={160} cy={178} rx={118} ry={12} fill={VIOLET} opacity={0.14} />
        <rect
          x={52}
          y={34}
          width={216}
          height={138}
          rx={24}
          fill="#FFFFFF"
          stroke="#E4DEFF"
          strokeWidth={2}
        />
        <path d="M52 58 a24 24 0 0 1 24 -24 h168 a24 24 0 0 1 24 24 v18 H52 Z" fill={soft} />
        <circle cx={84} cy={55} r={13} fill={violet} />
        <circle cx={84} cy={51} r={5} fill="#FFFFFF" />
        <path d="M75 63 a9 7 0 0 1 18 0 Z" fill="#FFFFFF" />
        <rect x={106} y={46} width={58} height={8} rx={4} fill={INK} opacity={0.78} />
        <rect x={106} y={59} width={36} height={6} rx={3} fill={MUTED} opacity={0.8} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} cx={92 + i * 34} cy={104} r={15} fill="#FBBF24" />
        ))}
        <rect x={76} y={132} width={168} height={8} rx={4} fill={LAVENDER} />
        <rect x={98} y={148} width={124} height={8} rx={4} fill={LAVENDER} opacity={0.75} />
        <ellipse
          cx={112}
          cy={58}
          rx={72}
          ry={30}
          fill="#FFFFFF"
          opacity={0.2}
          transform="rotate(-12 112 58)"
        />
        <g transform="rotate(8 272 150)">
          <rect
            x={240}
            y={118}
            width={58}
            height={58}
            rx={14}
            fill="#FFFFFF"
            stroke="#E4DEFF"
            strokeWidth={2}
          />
          <QrPattern x={250} y={128} cell={5.4} />
        </g>
      </g>
    );
  }

  // media-kit
  return (
    <g>
      <ellipse cx={160} cy={180} rx={116} ry={12} fill={VIOLET} opacity={0.14} />
      <rect
        x={72}
        y={22}
        width={176}
        height={152}
        rx={22}
        fill="#FFFFFF"
        stroke="#E4DEFF"
        strokeWidth={2}
      />
      <path d="M72 44 a22 22 0 0 1 22 -22 h132 a22 22 0 0 1 22 22 v26 H72 Z" fill={violet} />
      <circle cx={104} cy={46} r={15} fill="#FFFFFF" opacity={0.96} />
      <circle cx={104} cy={41} r={5.5} fill={VIOLET_DEEP} />
      <path d="M94 54 a10 8 0 0 1 20 0 Z" fill={VIOLET_DEEP} />
      <rect x={128} y={36} width={62} height={9} rx={4.5} fill="#FFFFFF" opacity={0.95} />
      <rect x={128} y={51} width={40} height={7} rx={3.5} fill="#FFFFFF" opacity={0.65} />
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={90 + i * 74} y={84} width={64} height={42} rx={13} fill={soft} />
          <rect
            x={102 + i * 74}
            y={94}
            width={30}
            height={9}
            rx={4.5}
            fill={VIOLET_DEEP}
            opacity={0.85}
          />
          <rect x={102 + i * 74} y={109} width={40} height={6} rx={3} fill={MUTED} opacity={0.8} />
        </g>
      ))}
      <polyline
        points="94,156 124,144 150,150 180,134 222,140"
        fill="none"
        stroke={VIOLET_DEEP}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse
        cx={126}
        cy={52}
        rx={70}
        ry={34}
        fill="#FFFFFF"
        opacity={0.18}
        transform="rotate(-12 126 52)"
      />
      <circle cx={256} cy={132} r={23} fill="#FDE68A" stroke="#F59E0B" strokeWidth={3} />
      <text x={256} y={141} textAnchor="middle" fontSize={23} fontWeight={800} fill="#92400E">
        ₹
      </text>
    </g>
  );
}

export function SectionArt({ kind, className, label }: SectionArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      viewBox="0 0 320 200"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={`${uid}-violet`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7C5CFF" />
          <stop offset="55%" stopColor={VIOLET} />
          <stop offset="100%" stopColor={VIOLET_DEEP} />
        </linearGradient>
        <linearGradient id={`${uid}-soft`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F4F1FF" />
          <stop offset="100%" stopColor="#DDD3FF" />
        </linearGradient>
        <linearGradient id={`${uid}-screen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F4F1FF" />
        </linearGradient>
      </defs>
      <Artwork kind={kind} uid={uid} />
    </svg>
  );
}
