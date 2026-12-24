export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogFaq {
  q: string;
  a: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  readTime: string;
  author: string;
  directAnswer: string;
  sections: BlogSection[];
  faqs: BlogFaq[];
  relatedLinks: { label: string; to: string }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "upi-payment-qr-code-safety-guide",
    title: "How to Create a QR Code for UPI Payments Safely",
    description:
      "Learn how to generate a UPI payment QR code using your VPA, verify it before printing, and avoid common tampering risks for shops and creators in India.",
    category: "UPI & Payments",
    publishedAt: "2026-12-20",
    readTime: "5 min read",
    author: "QRslice Team",
    directAnswer:
      "To create a safe UPI payment QR code, encode your exact UPI ID (VPA) and payee name into a standard upi://pay link, test-scan it in GPay or PhonePe to confirm the account name matches, and place printed standees inside your line of sight so no one can paste a sticker over them.",
    sections: [
      {
        heading: "What do you need before creating a UPI QR code?",
        paragraphs: [
          "You only need an active UPI ID (Virtual Payment Address) such as name@okaxis or shop@ybl and the exact display name linked to your bank account. You never need to share your UPI PIN, OTP, or bank password to generate a payment QR code.",
        ],
        bullets: [
          "Your exact UPI ID (double-check spelling and bank handle).",
          "Optional fixed amount only if you sell a single-price item.",
          "A clear payee name so customers recognize who they are paying.",
        ],
      },
      {
        heading: "How do you generate and test a UPI QR code?",
        paragraphs: [
          "Use QRslice's free UPI QR generator to create a clean scannable code directly in your browser. Before printing copies for a counter or poster, scan the preview with at least two UPI apps and check that the payee name shown on the payment screen matches yours.",
        ],
      },
      {
        heading: "What common mistakes should you avoid?",
        paragraphs: [
          "Never print a tiny QR code or use low-contrast colors like yellow dots on white paper. For physical counters, laminate the standee or use a rigid acrylic holder and inspect it regularly to make sure no third-party sticker has been placed over your code.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does QRslice charge a fee on UPI QR payments?",
        a: "No. QRslice charges 0% platform fee on direct UPI payments. Money moves directly from the payer's UPI app to your UPI ID.",
      },
      {
        q: "Is it safe to share my UPI ID on a QR code?",
        a: "Yes. A UPI ID can only be used to initiate a payment request to you. Never enter your UPI PIN to receive money.",
      },
    ],
    relatedLinks: [
      { label: "Free QR Tools", to: "/tools" },
      { label: "Templates", to: "/templates" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    slug: "link-in-bio-instagram-creators-india",
    title: "Link in Bio for Instagram Creators in India: Practical Guide",
    description:
      "Set up one clean link-in-bio page for your Instagram profile with social links, videos, UPI support, and a scannable QR code.",
    category: "Creators",
    publishedAt: "2026-12-20",
    readTime: "4 min read",
    author: "QRslice Team",
    directAnswer:
      "A good Instagram link-in-bio page puts your top 4 to 6 actions first—such as your latest video, WhatsApp contact, media kit, and direct UPI support button—inside one fast, mobile-friendly URL like qrslice.com/yourname that loads without clutter or ads.",
    sections: [
      {
        heading: "Why keep your bio page focused?",
        paragraphs: [
          "Instagram visitors open your link on a phone screen while scrolling. Grouping too many unprioritized links slows decisions. Lead with your main offer, then place social channels and secondary resources below.",
        ],
        bullets: [
          "Use short, action-oriented button labels (Watch latest video, Book a call).",
          "Keep your avatar, short bio, and primary link visible above the fold.",
          "Include a direct UPI tip button if your audience supports your work.",
        ],
      },
      {
        heading: "How do you pair your bio link with a QR code?",
        paragraphs: [
          "Every QRslice page includes a permanent QR code pointing to your URL. Print it on event badges, stickers, or desk cards so offline viewers land on the same page without typing your handle.",
        ],
      },
    ],
    faqs: [
      {
        q: "How much does a QRslice link-in-bio page cost?",
        a: "The Free plan is ₹0 forever and includes 1 creator page and up to 100 links. Pro is ₹149/month (₹1,430/year) and Business is ₹299/month (₹2,870/year).",
      },
      {
        q: "Do ads appear on my public creator page?",
        a: "No. Public QRslice creator pages do not show ads to your visitors.",
      },
    ],
    relatedLinks: [
      { label: "Creator Templates", to: "/templates" },
      { label: "Free QR Tools", to: "/tools" },
      { label: "Compare Plans", to: "/pricing" },
    ],
  },
  {
    slug: "qr-menu-for-cafes-and-restaurants",
    title: "How to Make a QR Menu for Cafes and Restaurants",
    description:
      "Build a mobile-friendly digital menu QR code for tables and counters that you can update anytime without reprinting.",
    category: "Food & Drink",
    publishedAt: "2026-12-20",
    readTime: "5 min read",
    author: "QRslice Team",
    directAnswer:
      "To make a QR menu that stays easy to update, host your menu items and prices on a mobile-friendly QRslice page instead of linking directly to a static PDF. Print the QR code once for your tables, then edit prices or sold-out dishes anytime while the same printed code keeps working.",
    sections: [
      {
        heading: "Why avoid raw PDF menus?",
        paragraphs: [
          "PDFs force guests to pinch-and-zoom on small phone screens and are slow on weak indoor mobile data. A lightweight web menu loads cleanly, groups items into readable categories, and lets you update pricing in seconds.",
        ],
      },
      {
        heading: "What should every table QR menu include?",
        paragraphs: [
          "Organize your menu by clear categories like Beverages, Snacks, and Combos. Add a quick WhatsApp order link or WiFi details if guests ask for them often.",
        ],
        bullets: [
          "Keep prices clearly aligned in INR (₹).",
          "Add a quiet zone (white margin) around the printed QR code.",
          "Test scanning from sitting height under typical cafe lighting.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need to reprint table QR codes when prices change?",
        a: "No. Update items on your hosted QRslice menu page and the same printed QR code continues to show the updated menu.",
      },
      {
        q: "Can I add a menu QR code on the Free plan?",
        a: "Yes. QRslice Free (₹0) supports hosted pages with a small Made with QRslice footer.",
      },
    ],
    relatedLinks: [
      { label: "Cafe & Menu Template", to: "/templates" },
      { label: "Free QR Tools", to: "/tools" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    slug: "wifi-qr-code-for-guests",
    title: "How to Create a WiFi QR Code for Guests and Cafes",
    description:
      "Let visitors join your WiFi in one scan without typing long passwords, plus tips for printing and keeping guest networks separate.",
    category: "Small Business",
    publishedAt: "2026-12-20",
    readTime: "4 min read",
    author: "QRslice Team",
    directAnswer:
      "A WiFi QR code stores your network name (SSID), encryption type (usually WPA/WPA2), and password in a standard WIFI: string. Guests point their phone camera at the printed code to join immediately without spelling out passwords.",
    sections: [
      {
        heading: "How should you set up guest WiFi safely?",
        paragraphs: [
          "Use a dedicated guest network on your router instead of sharing your main office or point-of-sale WiFi password. That keeps internal devices separated while still giving visitors convenient internet access.",
        ],
      },
      {
        heading: "Where should you place the WiFi QR code?",
        paragraphs: [
          "Display it at the counter, inside welcome tents on tables, or in waiting areas. Include the plain-text network name beside the QR code as a fallback for older laptops.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do guests need a special app to scan a WiFi QR code?",
        a: "No. Modern Android and iPhone cameras recognize WiFi QR codes natively and prompt to join the network.",
      },
      {
        q: "What happens if I change my WiFi password?",
        a: "A standard static WiFi QR code stores the old password, so print a new code after changing your router password—or point guests to a hosted QRslice WiFi page you can update anytime.",
      },
    ],
    relatedLinks: [
      { label: "Free QR Tools", to: "/tools" },
      { label: "Templates", to: "/templates" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    slug: "whatsapp-qr-code-for-small-business",
    title: "WhatsApp QR Code for Small Business: Setup and Best Practices",
    description:
      "Create a WhatsApp QR code with a pre-filled greeting message so customers can start inquiries or orders with one scan.",
    category: "Small Business",
    publishedAt: "2026-12-20",
    readTime: "4 min read",
    author: "QRslice Team",
    directAnswer:
      "A WhatsApp QR code encodes a wa.me link with your phone number (including country code 91 for India) and an optional pre-filled message. When scanned, it opens a direct chat so customers can inquire, order, or book without saving your number first.",
    sections: [
      {
        heading: "How do pre-filled WhatsApp messages help?",
        paragraphs: [
          "Adding a short pre-filled prompt like 'Hi, I would like to ask about pricing' removes friction for first-time customers and immediately tells you which poster, flyer, or standee brought the inquiry.",
        ],
        bullets: [
          "Always include the country code without + or spaces in the number field.",
          "Keep pre-filled messages concise and polite.",
          "Add a clear call to action under the QR code such as 'Scan to message on WhatsApp'.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can customers message me without saving my phone number?",
        a: "Yes. Scanning a wa.me QR code opens a direct chat thread even if your number is not in their contacts.",
      },
    ],
    relatedLinks: [
      { label: "Free QR Tools", to: "/tools" },
      { label: "Templates", to: "/templates" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    slug: "qr-code-for-salon-bookings-and-reviews",
    title: "QR Code for Salon Bookings and Reviews: Counter Setup Guide",
    description:
      "Use simple QR codes at the reception desk to collect bookings on WhatsApp and guide happy customers to your Google review page.",
    category: "Small Business",
    publishedAt: "2026-12-20",
    readTime: "4 min read",
    author: "QRslice Team",
    directAnswer:
      "Place two clearly labeled QR codes—or one QRslice page combining both—at your salon reception desk: one for booking appointments and one linking directly to your Google review form. Keep each code large enough to scan from arm's length.",
    sections: [
      {
        heading: "Should you use separate QR codes or one bio page?",
        paragraphs: [
          "If your counter is crowded, a single QRslice page with three clear buttons (Book Appointment, Price List, Leave a Review) keeps the desk tidy and lets you swap promotions without reprinting cards.",
        ],
      },
      {
        heading: "Where do review QR codes work best?",
        paragraphs: [
          "Mirror corners and checkout desks work well because guests have their phone out while finishing payment. Use honest, friendly labels such as 'Enjoyed your visit? Leave a quick review'.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I update my salon services list later?",
        a: "Yes. Hosted service pages and link-in-bio pages can be edited anytime from your QRslice dashboard without changing the printed QR code.",
      },
    ],
    relatedLinks: [
      { label: "Free QR Tools", to: "/tools" },
      { label: "Templates", to: "/templates" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    slug: "static-vs-dynamic-qr-code",
    title: "Static vs Dynamic QR Code: Which One Should You Print?",
    description:
      "Understand the practical difference between static and dynamic QR codes so you never waste money reprinting posters or flyers.",
    category: "QR Basics",
    publishedAt: "2026-12-20",
    readTime: "4 min read",
    author: "QRslice Team",
    directAnswer:
      "A static QR code embeds the final destination directly into the pattern and cannot be edited after printing. A dynamic QR code points to a short redirect URL you control, so you can change where it goes later and track scan counts without reprinting.",
    sections: [
      {
        heading: "When is a static QR code enough?",
        paragraphs: [
          "Use static QR codes for information that rarely changes, such as a permanent plain-text note, a fixed vCard, or a personal UPI ID you do not plan to rotate.",
        ],
      },
      {
        heading: "When should you use a dynamic QR code?",
        paragraphs: [
          "Choose dynamic QR codes for print campaigns, restaurant menus, event posters, packaging, and business cards where links may change over time or you want scan analytics.",
        ],
        bullets: [
          "Static: free, permanent, no redirect, no edits after print.",
          "Dynamic: editable destination, scan tracking, ideal for print.",
        ],
      },
    ],
    faqs: [
      {
        q: "Which QRslice plan includes dynamic QR routing?",
        a: "Pro (₹149/mo) unlocks high-res exports and extended analytics; Business (₹299/mo) includes dynamic QR routing and up to 3 link-in-bio profiles.",
      },
    ],
    relatedLinks: [
      { label: "Compare Plans", to: "/pricing" },
      { label: "Free QR Tools", to: "/tools" },
      { label: "Templates", to: "/templates" },
    ],
  },
  {
    slug: "how-to-print-qr-code-that-scans-first-time",
    title: "How to Print a QR Code That Scans the First Time",
    description:
      "A practical print checklist covering size, quiet zones, color contrast, and export formats (PNG vs SVG) for posters and stickers.",
    category: "QR Basics",
    publishedAt: "2026-12-20",
    readTime: "5 min read",
    author: "QRslice Team",
    directAnswer:
      "For reliable first-time scans, print dark modules on a light background, keep a blank margin (quiet zone) around all four sides, avoid stretching the image, size the code at least 2 cm wide for close-up cards (larger for posters), and test-scan the physical printout on both Android and iOS.",
    sections: [
      {
        heading: "What size should a printed QR code be?",
        paragraphs: [
          "A simple rule is to keep the QR code width at least one-tenth of the expected scanning distance. Business cards and table tents should use at least 2 to 3 cm; wall posters viewed from 1 meter away should be at least 10 cm wide.",
        ],
        bullets: [
          "Always use high contrast (dark ink on white or very light paper).",
          "Use matte paper or anti-glare lamination to prevent light reflections.",
          "Use SVG for large banners so edges stay crisp at any resolution.",
        ],
      },
      {
        heading: "Why do some printed QR codes fail?",
        paragraphs: [
          "Most failures come from inverted colors (light code on dark background), missing white margins, glossy glare under bright lights, or placing the code across a fold or curved bottle seam.",
        ],
      },
    ],
    faqs: [
      {
        q: "What export resolution does QRslice Free provide?",
        a: "Free provides a 512px PNG download. Pro (₹149/mo) and Business (₹299/mo) unlock 1024px high-resolution exports without watermarks.",
      },
    ],
    relatedLinks: [
      { label: "Free QR Tools", to: "/tools" },
      { label: "Pricing", to: "/pricing" },
      { label: "Templates", to: "/templates" },
    ],
  },
  {
    slug: "qr-code-for-freelancers-and-portfolio",
    title: "QR Code for Freelancers and Portfolios: Share Your Work Faster",
    description:
      "Turn resumes, pitch decks, and event badges into instant portfolio links using one clean QRslice page.",
    category: "Creators",
    publishedAt: "2026-12-20",
    readTime: "4 min read",
    author: "QRslice Team",
    directAnswer:
      "Adding a QR code on your resume, slide deck footer, or visiting card lets clients open your portfolio, rate card, and WhatsApp or email contact in one scan. Host all three on a single QRslice page so updates never break older PDFs or cards.",
    sections: [
      {
        heading: "What should a freelancer QR page show?",
        paragraphs: [
          "Keep it scannable: a one-line positioning statement, links to 2 or 3 best projects, a clear way to inquire, and optional payment/booking details.",
        ],
      },
      {
        heading: "Where should you place the QR code?",
        paragraphs: [
          "Top corner of a one-page resume, the final 'Thank You' slide of a client proposal, and the back of a matte business card are reliable placements.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I create a freelancer page on QRslice for free?",
        a: "Yes. QRslice Free (₹0) includes 1 page, up to 100 links, a WhatsApp button, and a UPI payment button.",
      },
    ],
    relatedLinks: [
      { label: "Freelancer Template", to: "/templates" },
      { label: "Free QR Tools", to: "/tools" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    slug: "upi-tips-zero-percent-fee-explained",
    title: "UPI Tips with 0% Platform Fee Explained",
    description:
      "How direct UPI tip buttons on QRslice work without wallets, middlemen, or percentage cuts.",
    category: "UPI & Payments",
    publishedAt: "2026-12-20",
    readTime: "3 min read",
    author: "QRslice Team",
    directAnswer:
      "QRslice's UPI tip button opens your supporter's own UPI app (such as GPay, PhonePe, or Paytm) pre-filled with your UPI ID. Because money transfers directly from their bank to yours—without passing through any QRslice wallet—QRslice charges a 0% platform fee.",
    sections: [
      {
        heading: "How is direct UPI different from a tipping wallet?",
        paragraphs: [
          "Wallet-based platforms collect funds first, hold them for days, and often deduct a percentage commission before payout. Direct UPI skips the middleman entirely so you receive tips in your linked bank account right away.",
        ],
      },
      {
        heading: "What about refunds for UPI tips?",
        paragraphs: [
          "Because QRslice never receives or holds supporter tip funds, QRslice cannot reverse or refund direct UPI tips. Supporters should contact the creator directly for any tip-related inquiry.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does QRslice hold my UPI tip money?",
        a: "No. Tips go straight from the visitor's UPI app to your linked UPI ID.",
      },
      {
        q: "Do I need a paid plan to add a UPI button?",
        a: "No. A direct UPI payment button is included on the Free (₹0) plan.",
      },
    ],
    relatedLinks: [
      { label: "Pricing", to: "/pricing" },
      { label: "Templates", to: "/templates" },
      { label: "Free QR Tools", to: "/tools" },
    ],
  },
];

export interface BlogPostImage {
  /** Public path under /public/blog/ */
  src: string;
  /** Absolute URL for Open Graph, Twitter cards, and BlogPosting JSON-LD */
  absoluteUrl: string;
  alt: string;
  width: number;
  height: number;
}

const BLOG_IMAGE_BASE = "https://www.qrslice.com/blog";

const IMAGE_CAFE = {
  src: "/blog/qrslice-cafe.webp",
  absoluteUrl: `${BLOG_IMAGE_BASE}/qrslice-cafe.webp`,
  width: 1200,
  height: 675,
};

const IMAGE_CREATOR = {
  src: "/blog/qrslice-creator.webp",
  absoluteUrl: `${BLOG_IMAGE_BASE}/qrslice-creator.webp`,
  width: 1200,
  height: 675,
};

const IMAGE_SALON = {
  src: "/blog/qrslice-salon.webp",
  absoluteUrl: `${BLOG_IMAGE_BASE}/qrslice-salon.webp`,
  width: 1200,
  height: 675,
};

const IMAGE_POST = {
  src: "/blog/qrslice-post.webp",
  absoluteUrl: `${BLOG_IMAGE_BASE}/qrslice-post.webp`,
  width: 1200,
  height: 675,
};

const BLOG_POST_IMAGES: Record<string, BlogPostImage> = {
  "upi-payment-qr-code-safety-guide": {
    ...IMAGE_POST,
    alt: "QRslice guide illustration for creating safe UPI payment QR codes",
  },
  "link-in-bio-instagram-creators-india": {
    ...IMAGE_CREATOR,
    alt: "QRslice creator link-in-bio page preview for Instagram creators in India",
  },
  "qr-menu-for-cafes-and-restaurants": {
    ...IMAGE_CAFE,
    alt: "QRslice QR menu preview for cafes and restaurants",
  },
  "wifi-qr-code-for-guests": {
    ...IMAGE_CAFE,
    alt: "QRslice WiFi QR code setup for cafe and hospitality guests",
  },
  "whatsapp-qr-code-for-small-business": {
    ...IMAGE_CAFE,
    alt: "QRslice WhatsApp QR code preview for small businesses",
  },
  "qr-code-for-salon-bookings-and-reviews": {
    ...IMAGE_SALON,
    alt: "QRslice QR code preview for salon bookings and customer reviews",
  },
  "static-vs-dynamic-qr-code": {
    ...IMAGE_POST,
    alt: "QRslice visual comparing static and dynamic QR codes",
  },
  "how-to-print-qr-code-that-scans-first-time": {
    ...IMAGE_POST,
    alt: "QRslice guide illustration for printing scannable QR codes",
  },
  "qr-code-for-freelancers-and-portfolio": {
    ...IMAGE_CREATOR,
    alt: "QRslice portfolio link-in-bio and QR code preview for freelancers",
  },
  "upi-tips-zero-percent-fee-explained": {
    ...IMAGE_POST,
    alt: "QRslice guide illustration for direct UPI tips with 0% platform fee",
  },
};

export function getBlogPostImage(slug: string): BlogPostImage {
  return (
    BLOG_POST_IMAGES[slug] ?? {
      ...IMAGE_POST,
      alt: "QRslice guide illustration",
    }
  );
}

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
