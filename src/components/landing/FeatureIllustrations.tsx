import React from "react";

/**
 * Custom SVG Feature Illustrations with CSS Micro-Animations
 * Replaces generic stock photography with high-converting, bespoke platform vectors.
 */

export function BioLinkIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#1E1145] via-[#2A185C] to-[#160B33] p-6 rounded-2xl ${className}`}
    >
      {/* Background ambient glow */}
      <div className="absolute -top-10 -left-10 h-32 w-32 rounded-full bg-primary/30 blur-2xl animate-pulse" />
      <div className="absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-[#5738F5]/20 blur-2xl" />

      {/* Mobile Device Mockup SVG */}
      <svg
        viewBox="0 0 340 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[320px] drop-shadow-2xl"
      >
        {/* Phone Frame */}
        <rect
          x="70"
          y="10"
          width="200"
          height="200"
          rx="28"
          fill="#0F0826"
          stroke="#4C2D8C"
          strokeWidth="2.5"
        />
        <rect x="80" y="20" width="180" height="180" rx="20" fill="#180F33" />

        {/* Dynamic Island / Notch */}
        <rect x="140" y="26" width="60" height="8" rx="4" fill="#0A041A" />

        {/* Creator Avatar with Pulsing Ring */}
        <circle cx="170" cy="56" r="18" fill="url(#avatarGrad)" />
        <circle
          cx="170"
          cy="56"
          r="21"
          stroke="#B9A8FF"
          strokeWidth="1.5"
          strokeDasharray="3 2"
          className="animate-spin"
          style={{ animationDuration: "12s" }}
        />
        <circle cx="170" cy="52" r="7" fill="#F7F5FF" />
        <path d="M158 66C158 60 163 59 170 59C177 59 182 60 182 66H158Z" fill="#F7F5FF" />

        {/* Verified Badge */}
        <circle cx="184" cy="66" r="5" fill="#5738F5" />
        <path
          d="M182 66L183.5 67.5L186.5 64.5"
          stroke="white"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Creator Name & Tag */}
        <rect x="135" y="80" width="70" height="5" rx="2.5" fill="#E2E8F0" />
        <rect x="145" y="89" width="50" height="4" rx="2" fill="#94A3B8" opacity="0.6" />

        {/* Link Buttons */}
        {/* Button 1: Glowing Featured Video */}
        <g className="cursor-pointer">
          <rect
            x="95"
            y="102"
            width="150"
            height="24"
            rx="8"
            fill="url(#btnGrad)"
            stroke="#5738F5"
            strokeWidth="1"
          />
          <polygon points="112,111 112,117 118,114" fill="#FFFFFF" />
          <rect x="124" y="111" width="70" height="4" rx="2" fill="#FFFFFF" />
          <circle cx="232" cy="114" r="3" fill="#22C55E" />
        </g>

        {/* Button 2: Store Preset */}
        <g>
          <rect
            x="95"
            y="132"
            width="150"
            height="22"
            rx="8"
            fill="#261A4D"
            stroke="#4C337D"
            strokeWidth="1"
          />
          <rect x="110" y="140" width="7" height="6" rx="1" fill="#B9A8FF" />
          <rect x="124" y="140" width="80" height="4" rx="2" fill="#EEEAFE" />
        </g>

        {/* Button 3: Social Audio Waveform */}
        <g>
          <rect
            x="95"
            y="160"
            width="150"
            height="22"
            rx="8"
            fill="#261A4D"
            stroke="#4C337D"
            strokeWidth="1"
          />
          {/* Animated sound bars */}
          <rect
            x="110"
            y="167"
            width="2"
            height="8"
            rx="1"
            fill="#B9A8FF"
            className="animate-pulse"
            style={{ animationDelay: "0ms" }}
          />
          <rect
            x="114"
            y="165"
            width="2"
            height="12"
            rx="1"
            fill="#B9A8FF"
            className="animate-pulse"
            style={{ animationDelay: "150ms" }}
          />
          <rect
            x="118"
            y="168"
            width="2"
            height="6"
            rx="1"
            fill="#B9A8FF"
            className="animate-pulse"
            style={{ animationDelay: "300ms" }}
          />
          <rect x="126" y="169" width="75" height="4" rx="2" fill="#EEEAFE" />
        </g>

        {/* Floating Pill: +2.4k Clicks */}
        <g filter="url(#shadowFilter)">
          <rect
            x="18"
            y="130"
            width="82"
            height="28"
            rx="14"
            fill="#0F0826"
            stroke="#5738F5"
            strokeWidth="1.5"
          />
          <circle cx="32" cy="144" r="6" fill="#22C55E" />
          <path
            d="M30 144L31.5 145.5L34.5 142.5"
            stroke="white"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <text
            x="44"
            y="148"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            +2.4k Clicks
          </text>
        </g>

        {/* Floating Pill: 100% Free */}
        <g filter="url(#shadowFilter)">
          <rect
            x="235"
            y="70"
            width="85"
            height="26"
            rx="13"
            fill="#0F0826"
            stroke="#5738F5"
            strokeWidth="1.5"
          />
          <text
            x="247"
            y="87"
            fill="#F7F5FF"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            Live Link
          </text>
        </g>

        {/* Gradients & Filters */}
        <defs>
          <linearGradient
            id="avatarGrad"
            x1="152"
            y1="38"
            x2="188"
            y2="74"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#5738F5" />
            <stop offset="1" stopColor="#D946EF" />
          </linearGradient>
          <linearGradient
            id="btnGrad"
            x1="95"
            y1="102"
            x2="245"
            y2="126"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#5738F5" />
            <stop offset="1" stopColor="#4328D9" />
          </linearGradient>
          <filter
            id="shadowFilter"
            x="0"
            y="50"
            width="340"
            height="150"
            filterUnits="userSpaceOnUse"
          >
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000000" floodOpacity="0.5" />
          </filter>
        </defs>
      </svg>
    </div>
  );
}

export function DigitalStoreIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#17142B] via-[#241457] to-[#17142B] p-6 rounded-2xl ${className}`}
    >
      <div className="absolute top-0 right-0 h-28 w-28 rounded-full bg-[#5738F5]/20 blur-2xl" />

      <svg
        viewBox="0 0 340 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[320px] drop-shadow-2xl"
      >
        {/* Background Card */}
        <rect
          x="40"
          y="20"
          width="260"
          height="180"
          rx="20"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="2"
        />

        {/* Digital Product Header */}
        <rect x="60" y="38" width="90" height="8" rx="4" fill="#B9A8FF" />
        <rect x="60" y="52" width="130" height="5" rx="2.5" fill="#64748B" />

        {/* Product Box Art */}
        <rect
          x="60"
          y="70"
          width="90"
          height="90"
          rx="14"
          fill="url(#storeBoxGrad)"
          stroke="#B9A8FF"
          strokeWidth="1"
        />
        {/* Box Icon: Download Package */}
        <circle cx="105" cy="105" r="20" fill="#17142B" fillOpacity="0.8" />
        <path
          d="M105 97V111M105 111L100 106M105 111L110 106"
          stroke="#B9A8FF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M96 115H114" stroke="#B9A8FF" strokeWidth="2" strokeLinecap="round" />

        {/* Pricing & Checkout Details */}
        <text
          x="165"
          y="88"
          fill="#F8FAFC"
          fontSize="13"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Creator Presets
        </text>
        <text
          x="165"
          y="104"
          fill="#94A3B8"
          fontSize="10"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Lightroom & LUTs
        </text>

        {/* Price & Zero Fee Tag */}
        <text
          x="165"
          y="128"
          fill="#B9A8FF"
          fontSize="16"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ₹499
        </text>
        <rect
          x="215"
          y="115"
          width="65"
          height="18"
          rx="9"
          fill="#241457"
          stroke="#22C55E"
          strokeWidth="1"
        />
        <text
          x="223"
          y="127"
          fill="#B9A8FF"
          fontSize="8"
          fontWeight="black"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          0% FEE
        </text>

        {/* Buy Now Button */}
        <rect x="165" y="138" width="115" height="26" rx="8" fill="#5738F5" />
        <text
          x="195"
          y="154"
          fill="#FFFFFF"
          fontSize="10"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Buy & Download
        </text>

        {/* Floating Confetti / Verified Delivery Badge */}
        <g>
          <rect
            x="15"
            y="145"
            width="110"
            height="30"
            rx="15"
            fill="#241457"
            stroke="#5738F5"
            strokeWidth="1.5"
          />
          <circle cx="30" cy="160" r="7" fill="#5738F5" />
          <path
            d="M28 160L29.5 161.5L32.5 158.5"
            stroke="white"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <text
            x="42"
            y="164"
            fill="#EEEAFE"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            Instant File Delivery
          </text>
        </g>

        <defs>
          <linearGradient
            id="storeBoxGrad"
            x1="60"
            y1="70"
            x2="150"
            y2="160"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#5738F5" />
            <stop offset="1" stopColor="#17142B" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function UpiTipJarIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#1C132E] via-[#24143D] to-[#120B20] p-6 rounded-2xl ${className}`}
    >
      <div className="absolute -top-6 left-1/2 -translate-x-1/2 h-28 w-44 rounded-full bg-[#D946EF]/15 blur-2xl" />

      <svg
        viewBox="0 0 340 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[320px] drop-shadow-2xl"
      >
        {/* Main Card */}
        <rect
          x="45"
          y="15"
          width="250"
          height="190"
          rx="22"
          fill="#100820"
          stroke="#3D206B"
          strokeWidth="2"
        />

        {/* UPI QR Code Container */}
        <rect x="65" y="35" width="90" height="90" rx="14" fill="#FFFFFF" />

        {/* Stylized QR Matrix */}
        <rect x="73" y="43" width="24" height="24" rx="4" fill="#1E1B4B" />
        <rect x="77" y="47" width="16" height="16" rx="2" fill="#FFFFFF" />
        <rect x="81" y="51" width="8" height="8" rx="1" fill="#5738F5" />

        <rect x="123" y="43" width="24" height="24" rx="4" fill="#1E1B4B" />
        <rect x="127" y="47" width="16" height="16" rx="2" fill="#FFFFFF" />
        <rect x="131" y="51" width="8" height="8" rx="1" fill="#5738F5" />

        <rect x="73" y="93" width="24" height="24" rx="4" fill="#1E1B4B" />
        <rect x="77" y="97" width="16" height="16" rx="2" fill="#FFFFFF" />
        <rect x="81" y="101" width="8" height="8" rx="1" fill="#5738F5" />

        {/* QR Center Brand Badge */}
        <circle cx="110" cy="80" r="9" fill="#5738F5" />
        <text
          x="107"
          y="84"
          fill="#FFFFFF"
          fontSize="9"
          fontWeight="black"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ₹
        </text>

        {/* UPI Provider Details */}
        <text
          x="170"
          y="55"
          fill="#D946EF"
          fontSize="12"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Direct UPI Tip
        </text>
        <text
          x="170"
          y="70"
          fill="#E2E8F0"
          fontSize="10"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Zero Fees • 100% Direct
        </text>
        <text
          x="170"
          y="85"
          fill="#94A3B8"
          fontSize="9"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          GPay • PhonePe • Paytm
        </text>

        {/* Animated Tip Amount Pills */}
        <g>
          <rect
            x="170"
            y="95"
            width="34"
            height="20"
            rx="6"
            fill="#2E1065"
            stroke="#5738F5"
            strokeWidth="1"
          />
          <text
            x="178"
            y="109"
            fill="#EEEAFE"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            ₹50
          </text>

          <rect x="210" y="95" width="38" height="20" rx="6" fill="#5738F5" />
          <text
            x="217"
            y="109"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            ₹200
          </text>

          <rect
            x="254"
            y="95"
            width="34"
            height="20"
            rx="6"
            fill="#2E1065"
            stroke="#5738F5"
            strokeWidth="1"
          />
          <text
            x="260"
            y="109"
            fill="#EEEAFE"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            ₹500
          </text>
        </g>

        {/* Floating Toast Notification */}
        <g>
          <rect
            x="55"
            y="145"
            width="230"
            height="38"
            rx="12"
            fill="#1F1338"
            stroke="#4328D9"
            strokeWidth="1.5"
          />
          <circle cx="75" cy="164" r="11" fill="#4328D9" />
          <text
            x="72"
            y="168"
            fill="#FFFFFF"
            fontSize="11"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            ✓
          </text>
          <text
            x="94"
            y="159"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            ₹200 Tip Received!
          </text>
          <text
            x="94"
            y="172"
            fill="#B9A8FF"
            fontSize="8"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            From Rahul via Google Pay • Settled instantly
          </text>
        </g>
      </svg>
    </div>
  );
}

export function MediaKitIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#17142B] via-[#241457] to-[#17142B] p-6 rounded-2xl ${className}`}
    >
      <div className="absolute top-0 right-10 h-28 w-28 rounded-full bg-[#5738F5]/20 blur-2xl" />

      <svg
        viewBox="0 0 340 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[320px] drop-shadow-2xl"
      >
        {/* Main Card */}
        <rect
          x="35"
          y="18"
          width="270"
          height="184"
          rx="20"
          fill="#17142B"
          stroke="#241457"
          strokeWidth="2"
        />

        {/* Header: Verified Creator Stats */}
        <circle cx="58" cy="42" r="13" fill="#5738F5" />
        <text
          x="54"
          y="46"
          fill="#FFFFFF"
          fontSize="11"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          M
        </text>
        <text
          x="78"
          y="40"
          fill="#F7F5FF"
          fontSize="11"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Verified Media Kit
        </text>
        <text
          x="78"
          y="52"
          fill="#DDD3FF"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Live 30-Day Growth & Reach
        </text>

        {/* Stats Chips */}
        <rect
          x="50"
          y="65"
          width="70"
          height="34"
          rx="8"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1"
        />
        <text
          x="58"
          y="80"
          fill="#EEEAFE"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Impressions
        </text>
        <text
          x="58"
          y="94"
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          3.4M
        </text>

        <rect
          x="130"
          y="65"
          width="70"
          height="34"
          rx="8"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1"
        />
        <text
          x="138"
          y="80"
          fill="#EEEAFE"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Avg CTR
        </text>
        <text
          x="138"
          y="94"
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          5.2%
        </text>

        <rect
          x="210"
          y="65"
          width="75"
          height="34"
          rx="8"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1"
        />
        <text
          x="218"
          y="80"
          fill="#EEEAFE"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Audience
        </text>
        <text
          x="218"
          y="94"
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          89% IN
        </text>

        {/* Upward Growth Chart Line */}
        <g>
          {/* Chart Grid Lines */}
          <line
            x1="50"
            y1="120"
            x2="285"
            y2="120"
            stroke="#4328D9"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.4"
          />
          <line
            x1="50"
            y1="150"
            x2="285"
            y2="150"
            stroke="#4328D9"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.4"
          />
          <line x1="50" y1="180" x2="285" y2="180" stroke="#4328D9" strokeWidth="1" opacity="0.6" />

          {/* Glowing Area Fill */}
          <path
            d="M50 165 C85 155, 120 160, 155 135 C190 110, 225 130, 260 100 L280 95 L280 180 L50 180 Z"
            fill="url(#chartGrad)"
            opacity="0.4"
          />

          {/* Smooth Curve */}
          <path
            d="M50 165 C85 155, 120 160, 155 135 C190 110, 225 130, 260 100 L280 95"
            stroke="#B9A8FF"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Peak Pulsing Dot */}
          <circle cx="280" cy="95" r="5" fill="#B9A8FF" />
          <circle
            cx="280"
            cy="95"
            r="9"
            stroke="#DDD3FF"
            strokeWidth="1.5"
            opacity="0.7"
            className="animate-ping"
          />
        </g>

        {/* Floating Brand Partnership Tag */}
        <rect
          x="180"
          y="28"
          width="105"
          height="22"
          rx="11"
          fill="#241457"
          stroke="#B9A8FF"
          strokeWidth="1"
        />
        <text
          x="190"
          y="42"
          fill="#EEEAFE"
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          🤝 Brand Ready
        </text>

        <defs>
          <linearGradient
            id="chartGrad"
            x1="165"
            y1="95"
            x2="165"
            y2="180"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#5738F5" />
            <stop offset="1" stopColor="#17142B" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export function QrTechIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#1F1738] via-[#2A1E4D] to-[#140E26] p-6 rounded-2xl ${className}`}
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-36 w-36 rounded-full bg-[#4328D9]/25 blur-3xl" />

      <svg
        viewBox="0 0 340 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[320px] drop-shadow-2xl"
      >
        {/* Outer Scanner Reticle Frame */}
        <rect
          x="75"
          y="15"
          width="190"
          height="190"
          rx="24"
          fill="#0C071C"
          stroke="#3F2573"
          strokeWidth="2"
        />

        {/* Corner Targeting Brackets */}
        <path d="M85 35 V25 H95" stroke="#5738F5" strokeWidth="3" strokeLinecap="round" />
        <path d="M245 25 H255 V35" stroke="#5738F5" strokeWidth="3" strokeLinecap="round" />
        <path d="M85 185 V195 H95" stroke="#5738F5" strokeWidth="3" strokeLinecap="round" />
        <path d="M245 195 H255 V185" stroke="#5738F5" strokeWidth="3" strokeLinecap="round" />

        {/* QR Code Matrix (Stylized Vector) */}
        <g fill="#FFFFFF">
          {/* Top-Left Eye */}
          <rect x="95" y="35" width="36" height="36" rx="8" fill="#5738F5" />
          <rect x="101" y="41" width="24" height="24" rx="4" fill="#0C071C" />
          <rect x="107" y="47" width="12" height="12" rx="2" fill="#EEEAFE" />

          {/* Top-Right Eye */}
          <rect x="209" y="35" width="36" height="36" rx="8" fill="#5738F5" />
          <rect x="215" y="41" width="24" height="24" rx="4" fill="#0C071C" />
          <rect x="221" y="47" width="12" height="12" rx="2" fill="#EEEAFE" />

          {/* Bottom-Left Eye */}
          <rect x="95" y="149" width="36" height="36" rx="8" fill="#5738F5" />
          <rect x="101" y="155" width="24" height="24" rx="4" fill="#0C071C" />
          <rect x="107" y="161" width="12" height="12" rx="2" fill="#EEEAFE" />

          {/* Data Modules */}
          <rect x="145" y="38" width="10" height="10" rx="2" fill="#B9A8FF" />
          <rect x="165" y="38" width="10" height="10" rx="2" fill="#EEEAFE" />
          <rect x="185" y="38" width="10" height="10" rx="2" fill="#B9A8FF" />

          <rect x="145" y="58" width="10" height="10" rx="2" fill="#EEEAFE" />
          <rect x="175" y="58" width="20" height="10" rx="2" fill="#B9A8FF" />

          <rect x="145" y="152" width="20" height="10" rx="2" fill="#B9A8FF" />
          <rect x="175" y="152" width="10" height="10" rx="2" fill="#EEEAFE" />
          <rect x="195" y="152" width="20" height="10" rx="2" fill="#B9A8FF" />

          <rect x="145" y="172" width="10" height="10" rx="2" fill="#EEEAFE" />
          <rect x="165" y="172" width="20" height="10" rx="2" fill="#B9A8FF" />
          <rect x="195" y="172" width="10" height="10" rx="2" fill="#EEEAFE" />
        </g>

        {/* Center QR Logo Badge */}
        <circle cx="170" cy="110" r="16" fill="#5738F5" stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M164 105H176V115H164Z" fill="#FFFFFF" />
        <circle cx="170" cy="110" r="3" fill="#5738F5" />

        {/* Animated Laser Scanning Beam */}
        <g className="animate-pulse">
          <line
            x1="80"
            y1="110"
            x2="260"
            y2="110"
            stroke="#B9A8FF"
            strokeWidth="2.5"
            filter="url(#laserGlow)"
          />
          <polygon points="80,105 260,105 260,115 80,115" fill="url(#laserGrad)" opacity="0.3" />
        </g>

        {/* Live Decoded Result Pill */}
        <g>
          <rect
            x="95"
            y="180"
            width="150"
            height="26"
            rx="13"
            fill="#1E1145"
            stroke="#5738F5"
            strokeWidth="1.5"
          />
          <circle cx="108" cy="193" r="4" fill="#22C55E" />
          <text
            x="118"
            y="197"
            fill="#F7F5FF"
            fontSize="9"
            fontWeight="bold"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            qrslice.com/alex
          </text>
        </g>

        <defs>
          <filter
            id="laserGlow"
            x="70"
            y="100"
            width="200"
            height="20"
            filterUnits="userSpaceOnUse"
          >
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <linearGradient
            id="laserGrad"
            x1="80"
            y1="105"
            x2="260"
            y2="115"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#B9A8FF" />
            <stop offset="0.5" stopColor="#B9A8FF" />
            <stop offset="1" stopColor="#B9A8FF" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

// ----------------------------------------------------
// 6 Free Creator Tools Micro-Illustrations
// ----------------------------------------------------

export function ToolQrIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#180E2E] to-[#251545] p-4 ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[240px]"
      >
        {/* Frame */}
        <rect
          x="50"
          y="10"
          width="180"
          height="120"
          rx="16"
          fill="#0C071C"
          stroke="#4C2D8C"
          strokeWidth="1.5"
        />
        {/* QR Preview Mini */}
        <rect x="70" y="25" width="45" height="45" rx="6" fill="#FFFFFF" />
        <rect x="75" y="30" width="12" height="12" fill="#5738F5" rx="2" />
        <rect x="98" y="30" width="12" height="12" fill="#5738F5" rx="2" />
        <rect x="75" y="53" width="12" height="12" fill="#5738F5" rx="2" />

        {/* Color Palette Presets */}
        <circle cx="140" cy="35" r="7" fill="#5738F5" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="160" cy="35" r="7" fill="#D946EF" />
        <circle cx="180" cy="35" r="7" fill="#5738F5" />
        <circle cx="200" cy="35" r="7" fill="#D946EF" />

        {/* Specs */}
        <rect x="130" y="55" width="85" height="16" rx="4" fill="#20133D" />
        <text
          x="138"
          y="66"
          fill="#DDD3FF"
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Resolution: 2048px
        </text>

        {/* Vector SVG Badge */}
        <rect x="70" y="82" width="145" height="24" rx="6" fill="#5738F5" />
        <text
          x="98"
          y="97"
          fill="#FFFFFF"
          fontSize="9"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Download Vector SVG
        </text>
      </svg>
    </div>
  );
}

export function ToolUtmIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#17142B] to-[#241457] p-4 ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[240px]"
      >
        <rect
          x="40"
          y="10"
          width="200"
          height="120"
          rx="16"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1.5"
        />
        {/* URL Bar */}
        <rect
          x="55"
          y="25"
          width="170"
          height="24"
          rx="6"
          fill="#17142B"
          stroke="#5738F5"
          strokeWidth="1"
        />
        <text x="65" y="40" fill="#DDD3FF" fontSize="8" fontFamily="monospace">
          https://qrslice.link/sum
        </text>

        {/* Tag Chips */}
        <rect x="55" y="60" width="75" height="18" rx="5" fill="#4328D9" />
        <text
          x="62"
          y="72"
          fill="#EEEAFE"
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          source=youtube
        </text>

        <rect x="138" y="60" width="87" height="18" rx="5" fill="#4328D9" />
        <text
          x="145"
          y="72"
          fill="#EEEAFE"
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          medium=bio_link
        </text>

        {/* Copy Button */}
        <rect x="55" y="88" width="170" height="24" rx="6" fill="#5738F5" />
        <text
          x="95"
          y="103"
          fill="#FFFFFF"
          fontSize="9"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ✓ Copy Tracked URL
        </text>
      </svg>
    </div>
  );
}

export function ToolBioIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#2D1236] to-[#40194C] p-4 ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[240px]"
      >
        <rect
          x="40"
          y="10"
          width="200"
          height="120"
          rx="16"
          fill="#1C0B22"
          stroke="#662277"
          strokeWidth="1.5"
        />
        {/* Bio Card Simulation */}
        <circle cx="65" cy="35" r="12" fill="#D946EF" />
        <text
          x="61"
          y="39"
          fill="#FFFFFF"
          fontSize="10"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          A
        </text>
        <text
          x="85"
          y="32"
          fill="#F7F5FF"
          fontSize="9"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Alex Chen
        </text>
        <text
          x="85"
          y="44"
          fill="#DDD3FF"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Tech & Indie Creator
        </text>

        {/* Generated Bio Lines with Cursor */}
        <rect x="55" y="58" width="140" height="4" rx="2" fill="#D946EF" />
        <rect x="55" y="68" width="115" height="4" rx="2" fill="#D946EF" />
        <rect x="173" y="66" width="2" height="8" fill="#F7F5FF" className="animate-pulse" />

        {/* Counter Ring */}
        <circle cx="215" cy="35" r="12" stroke="#4A1556" strokeWidth="2.5" />
        <circle
          cx="215"
          cy="35"
          r="12"
          stroke="#D946EF"
          strokeWidth="2.5"
          strokeDasharray="50 75"
        />
        <text
          x="207"
          y="38"
          fill="#FFFFFF"
          fontSize="7"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          142
        </text>

        {/* Hashtags */}
        <rect x="55" y="85" width="50" height="16" rx="4" fill="#4A1556" />
        <text
          x="61"
          y="96"
          fill="#EEEAFE"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          #creators
        </text>
        <rect x="110" y="85" width="50" height="16" rx="4" fill="#4A1556" />
        <text
          x="116"
          y="96"
          fill="#EEEAFE"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          #youtube
        </text>
      </svg>
    </div>
  );
}

export function ToolIncomeIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#17142B] to-[#241457] p-4 ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[240px]"
      >
        <rect
          x="40"
          y="10"
          width="200"
          height="120"
          rx="16"
          fill="#17142B"
          stroke="#241457"
          strokeWidth="1.5"
        />
        {/* Slider Simulation */}
        <text
          x="55"
          y="32"
          fill="#EEEAFE"
          fontSize="9"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Audience: 50,000
        </text>
        <rect x="55" y="40" width="170" height="6" rx="3" fill="#241457" />
        <rect x="55" y="40" width="110" height="6" rx="3" fill="#5738F5" />
        <circle cx="165" cy="43" r="7" fill="#FFFFFF" stroke="#5738F5" strokeWidth="2" />

        {/* Savings Metric */}
        <rect
          x="55"
          y="60"
          width="170"
          height="50"
          rx="10"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1"
        />
        <text
          x="68"
          y="78"
          fill="#DDD3FF"
          fontSize="8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Annual Savings with QRslice (0% Fee)
        </text>
        <text
          x="68"
          y="98"
          fill="#B9A8FF"
          fontSize="16"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          +₹1,44,000
        </text>
      </svg>
    </div>
  );
}

export function ToolInvoiceIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#1E1E28] to-[#2E2E3D] p-4 ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[240px]"
      >
        {/* Paper Sheet */}
        <rect x="60" y="8" width="160" height="124" rx="8" fill="#FFFFFF" />

        {/* Invoice Header */}
        <rect x="75" y="20" width="45" height="5" rx="2" fill="#1E293B" />
        <rect x="75" y="28" width="30" height="3" rx="1.5" fill="#94A3B8" />

        {/* Line Items */}
        <rect x="75" y="42" width="130" height="1" fill="#E2E8F0" />
        <rect x="75" y="50" width="70" height="4" rx="2" fill="#475569" />
        <text
          x="180"
          y="55"
          fill="#17142B"
          fontSize="7"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ₹45,000
        </text>

        <rect x="75" y="64" width="60" height="4" rx="2" fill="#475569" />
        <text
          x="180"
          y="69"
          fill="#17142B"
          fontSize="7"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ₹15,000
        </text>

        <rect x="75" y="78" width="130" height="1" fill="#CBD5E1" />
        <text
          x="140"
          y="92"
          fill="#17142B"
          fontSize="9"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Total: ₹60,000
        </text>

        {/* Paid Stamp */}
        <g transform="rotate(-12 110 95)">
          <rect
            x="80"
            y="85"
            width="60"
            height="20"
            rx="4"
            fill="none"
            stroke="#4328D9"
            strokeWidth="1.5"
          />
          <text
            x="92"
            y="99"
            fill="#4328D9"
            fontSize="9"
            fontWeight="black"
            letterSpacing="1"
            fontFamily="'Plus Jakarta Sans', sans-serif"
          >
            PAID
          </text>
        </g>
      </svg>
    </div>
  );
}

export function ToolRateIllustration({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#17142B] to-[#241457] p-4 ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[240px]"
      >
        <rect
          x="40"
          y="10"
          width="200"
          height="120"
          rx="16"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1.5"
        />

        {/* Tier Cards */}
        {/* Standard Tier */}
        <rect
          x="55"
          y="24"
          width="75"
          height="85"
          rx="8"
          fill="#17142B"
          stroke="#5738F5"
          strokeWidth="1"
        />
        <text
          x="63"
          y="40"
          fill="#DDD3FF"
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Standard Reel
        </text>
        <text
          x="63"
          y="60"
          fill="#FFFFFF"
          fontSize="13"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ₹28,500
        </text>
        <rect x="63" y="72" width="58" height="14" rx="3" fill="#5738F5" />
        <text
          x="67"
          y="82"
          fill="#FFFFFF"
          fontSize="7"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Benchmark Rate
        </text>

        {/* Dedicated Video Tier */}
        <rect
          x="140"
          y="24"
          width="85"
          height="85"
          rx="8"
          fill="#17142B"
          stroke="#4328D9"
          strokeWidth="1"
        />
        <text
          x="148"
          y="40"
          fill="#DDD3FF"
          fontSize="8"
          fontWeight="bold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          Dedicated YT
        </text>
        <text
          x="148"
          y="60"
          fill="#FFFFFF"
          fontSize="13"
          fontWeight="extrabold"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          ₹75,000
        </text>
        <rect
          x="148"
          y="72"
          width="68"
          height="14"
          rx="3"
          fill="#17142B"
          stroke="#5738F5"
          strokeWidth="0.8"
        />
        <text
          x="153"
          y="82"
          fill="#DDD3FF"
          fontSize="7"
          fontFamily="'Plus Jakarta Sans', sans-serif"
        >
          1.85x Multiplier
        </text>
      </svg>
    </div>
  );
}
