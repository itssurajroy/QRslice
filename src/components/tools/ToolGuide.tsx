import { Check } from "lucide-react";
import { getToolById, type ToolSlug } from "@/lib/tools-catalog";
import { faqJsonLd, howToJsonLd } from "@/lib/seo";

/**
 * Shared "how it works / where it helps" section for every tool page.
 *
 * One data map keeps every tool route lean: each route renders
 * <ToolGuide toolId="..." /> once, above RelatedTools. Steps and use
 * cases are written per tool and describe what the tool actually does.
 * FAQs live here only for the tools whose route has no FAQ block of its
 * own, so no page shows the same questions twice.
 */

interface ToolGuideContent {
  steps: [string, string, string];
  useCases: [string, string, string];
  faqs?: { q: string; a: string }[];
}

const GUIDE: Record<ToolSlug, ToolGuideContent> = {
  "url-qr-generator": {
    steps: [
      "Paste the full website or landing-page URL and check the test link opens the right page.",
      "Pick an error-correction level; Medium suits most print, High helps if the code may get scratched or covered.",
      "Download the PNG for screens or the vector SVG for print, then scan the file once before you publish it.",
    ],
    useCases: [
      "Posters, packaging and stickers that send people to a product or offer page.",
      "Video outros, slides and stream overlays where viewers scan instead of typing.",
      "Table tents and receipts linking to a booking, feedback or ordering page.",
    ],
  },
  "upi-qr-generator": {
    steps: [
      "Enter your UPI ID exactly as your bank or payment app shows it, and add a payee name.",
      "Choose an open amount for everyday payments, or fix the amount for a set bill or fee.",
      "Download the code, print it at the counter, and make one small test payment to confirm it lands in your account.",
    ],
    useCases: [
      "Shop counters, food stalls and salons taking Google Pay, PhonePe, Paytm or BHIM payments.",
      "Invoices, delivery boxes and service bills with the amount already filled in.",
      "Events and collections where cash handling slows the queue down.",
    ],
  },
  "wifi-qr-generator": {
    steps: [
      "Type the network name (SSID) exactly as it appears, then the password and security type.",
      "Check the preview and, if your router uses a hidden network, switch on the hidden-SSID option.",
      "Download and print the code for the counter or table; regenerate it whenever the password changes.",
    ],
    useCases: [
      "Cafes, salons and waiting rooms where guests ask for the WiFi password all day.",
      "Home guests and rental stays, without reading out a long password.",
      "Offices and studios giving visitors guest-network access without sharing the main network.",
    ],
  },
  "whatsapp-qr-generator": {
    steps: [
      "Enter the WhatsApp number with country code, the way customers would dial it.",
      "Add a short pre-filled message such as an enquiry or booking request, if you want one.",
      "Download the PNG or SVG and test-scan it to confirm the chat opens with the right number.",
    ],
    useCases: [
      "Shop boards, packaging and delivery boxes that start a support or order chat.",
      "Property, service and class listings where enquiries should land on WhatsApp.",
      "Event stalls and exhibitions collecting leads without a paper form.",
    ],
  },
  "vcard-qr-generator": {
    steps: [
      "Fill in your name, phone, email, company and role as you want them saved.",
      "Check the preview; the code carries a standard vCard, so phones offer to save the contact.",
      "Download the QR for print, or the .vcf file to send digitally, and test it on your own phone.",
    ],
    useCases: [
      "Business cards and ID badges that save your details in one tap.",
      "Conference and networking events where paper cards get lost.",
      "Email signatures and proposals with a scannable contact block.",
    ],
  },
  "custom-qr-generator": {
    steps: [
      "Choose what the QR should do: link, WiFi, UPI, contact card, event and more.",
      "Style it with your colours, frame and logo; the contrast check warns you if a combination may not scan.",
      "Download PNG or vector SVG and scan-test the final file at the size you will print it.",
    ],
    useCases: [
      "Branded packaging, labels and merchandise that still scan reliably.",
      "One studio for every QR type a shop or creator needs, instead of separate tools.",
      "Print runs where the code must match brand colours without losing scannability.",
    ],
  },
  "link-in-bio-qr-generator": {
    steps: [
      "Enter the link to your QRslice page, or the profile link you want the code to open.",
      "Check the live phone preview so the destination looks right before you print.",
      "Download the PNG or SVG for packaging, posters and video outros; update the page links anytime without reprinting.",
    ],
    useCases: [
      "Packaging and inserts that turn buyers into followers and repeat customers.",
      "Posters, standees and market stalls pointing to one page with every link.",
      "Video outros and live streams where viewers scan to reach your store or socials.",
    ],
  },
  "qr-generator": {
    steps: [
      "Paste a link or type short text; the QR updates live as you type.",
      "Pick a colour if you like, keeping enough contrast against the background to scan well.",
      "Download the PNG for digital use or the vector SVG for print, then scan-test it once.",
    ],
    useCases: [
      "Quick codes for a form, document or page you need to share in the room.",
      "Slides, handouts and notices where a long URL would be painful to type.",
      "Labels and tags carrying a short note, code or reference.",
    ],
    faqs: [
      {
        q: "What is the difference between this and the custom QR designer?",
        a: "This is the fast, simple generator for a link or text. The custom designer adds every QR type (WiFi, UPI, vCard, events), frames, a centre logo and contrast checks.",
      },
      {
        q: "Does the QR code expire or track scans?",
        a: "No. It is a static code: your link or text is encoded directly in the pattern, with no redirect, expiry or scan tracking.",
      },
      {
        q: "Why does my free download have a caption?",
        a: "Free downloads are 512px PNGs with a small Made with QRslice caption below the code. Pro removes the caption and exports 1024px PNGs with premium designs.",
      },
    ],
  },
  "qr-code-scanner": {
    steps: [
      "Allow camera access to scan live, or drop in an image or screenshot of the code.",
      "Read the decoded content and check the destination before opening anything.",
      "Copy the text or link, or open it only if it matches what you expected.",
    ],
    useCases: [
      "Checking a code on a poster, parcel or payment standee before trusting it.",
      "Reading codes from screenshots and photos when no second phone is handy.",
      "Verifying your own printed codes decode to the right link.",
    ],
  },
  "utm-builder": {
    steps: [
      "Paste the destination URL, then set source, medium and campaign using your naming convention.",
      "Use a platform preset for Instagram, TikTok or YouTube, or type values manually; spaces and capitals are cleaned up.",
      "Copy the tagged URL for your post or ad, or download its QR code for print.",
    ],
    useCases: [
      "Telling apart traffic from a bio link, a story, a poster and a paid ad in analytics.",
      "Campaigns run by a team that needs one consistent naming pattern.",
      "Printed QR codes whose scans still show up as a named campaign.",
    ],
    faqs: [
      {
        q: "What do source, medium and campaign mean?",
        a: "Source is where the click came from (instagram), medium is the channel type (social, cpc, qr) and campaign is the specific push (diwali-sale). Analytics groups visits by these three values.",
      },
      {
        q: "Will UTM tags change where the link goes?",
        a: "No. The page is the same; the tags only label the visit so your analytics can attribute it. Keep values lowercase and consistent or reports split into duplicates.",
      },
      {
        q: "Can I put a UTM link inside a QR code?",
        a: "Yes. Build the tagged URL here, then generate its QR code so offline scans are measured like any other campaign click.",
      },
    ],
  },
  "bio-generator": {
    steps: [
      "Pick your platform and niche, then add the facts only you can claim: role, proof, offer.",
      "Generate drafts and watch the character counter so the bio fits the platform limit.",
      "Edit every line so it only claims what is true for you, then copy it into your profile.",
    ],
    useCases: [
      "A sharper Instagram, X or LinkedIn bio that says who you help and what to tap next.",
      "Caption hooks for posts when you are staring at a blank box.",
      "Refreshing an old profile before a launch, collab or job search.",
    ],
    faqs: [
      {
        q: "Are the generated bios ready to paste as-is?",
        a: "Treat them as drafts. Replace any claim, number or credential with your real details before publishing; the tool cannot know what is true for you.",
      },
      {
        q: "Why does the character counter matter?",
        a: "Each platform truncates bios at a different length. The counter warns you before your call to action gets cut off.",
      },
      {
        q: "Does this write captions too?",
        a: "Yes, the same flow drafts caption hooks and calls to action you can adapt per post.",
      },
    ],
  },
  "income-calculator": {
    steps: [
      "Enter your audience size and the assumptions you believe: views, conversion, prices.",
      "Adjust product, sponsorship and platform-fee splits to match how you actually earn.",
      "Read the monthly and annual estimate as a planning range, then copy the summary for your notes.",
    ],
    useCases: [
      "Sanity-checking whether a product launch can replace a salary goal.",
      "Comparing a 0% platform fee against a marketplace cut on the same sales.",
      "Setting sponsorship and product targets for the next quarter.",
    ],
    faqs: [
      {
        q: "Is this a prediction of what I will earn?",
        a: "No. It is arithmetic on your own assumptions, not a promise. Small changes in conversion or price move the result a lot, so test a low and high case.",
      },
      {
        q: "What should I enter if I have no sales yet?",
        a: "Start with conservative conversion (well under 1% of viewers) and your planned price, then treat the output as a target to validate, not income.",
      },
      {
        q: "Does the estimate include taxes or costs?",
        a: "No. It estimates gross creator revenue before tax, production costs and refunds. Budget those separately.",
      },
    ],
  },
  "invoice-generator": {
    steps: [
      "Add your details, the client's details and one line item per deliverable with its price.",
      "Apply a discount or GST rate if they apply; totals update as you type.",
      "Print or save the invoice as a PDF from your browser and send it with your UPI QR for payment.",
    ],
    useCases: [
      "Brand sponsorship and UGC invoices that look professional without accounting software.",
      "Freelance design, editing and consulting bills with GST split out.",
      "Quick payment requests where the client can scan and pay by UPI.",
    ],
    faqs: [
      {
        q: "Is this invoice valid for GST filing?",
        a: "It produces a clean invoice document with tax computed, but whether it meets your registration and filing requirements depends on your status. Confirm with your accountant for formal compliance.",
      },
      {
        q: "Where is my invoice data stored?",
        a: "In your browser while you work. Download or print the PDF to keep a copy; do not rely on the tab staying open.",
      },
      {
        q: "Can the client pay from the invoice?",
        a: "Yes, if you add your UPI details the invoice carries a payment QR the client can scan with any UPI app.",
      },
    ],
  },
  "rate-calculator": {
    steps: [
      "Enter your platform, average views and engagement rate from your recent posts.",
      "Set your base CPM and currency; the estimate adjusts for engagement quality.",
      "Copy the quote and pitch email draft, then adjust for usage rights, exclusivity and revisions before sending.",
    ],
    useCases: [
      "Pricing a first brand deal without guessing or copying someone else's rate.",
      "Checking whether an offered budget is fair for your actual reach.",
      "Building a rate card across Instagram, YouTube and other platforms.",
    ],
    faqs: [
      {
        q: "What is CPM and why does it drive the rate?",
        a: "CPM is the price per thousand views. Brands budget this way, so your average views multiplied by a fair CPM is the starting point for a quote.",
      },
      {
        q: "What should I charge extra for?",
        a: "Paid usage (whitelisting), exclusivity, raw files, extra revisions and rush delivery are separate from the post fee. Price them as add-ons.",
      },
      {
        q: "Is the suggested rate guaranteed to be accepted?",
        a: "No. It is a defensible starting number based on your metrics; final pricing depends on the brand, category and deliverables.",
      },
    ],
  },
  "google-review-qr-generator": {
    steps: [
      "Paste your Google review link from your Business Profile.",
      "Check the preview opens the review form, not just your listing page.",
      "Download the QR or printable standee and place it where happy customers pause: counter, table or packaging.",
    ],
    useCases: [
      "Cafes, salons, clinics and shops turning footfall into Google reviews.",
      "Packaging inserts and delivery boxes asking for a review after purchase.",
      "Service visits where the technician hands over a card to scan.",
    ],
  },
  "menu-qr-generator": {
    steps: [
      "Paste the link to your online menu or hosted PDF.",
      "Preview the code and confirm the menu opens fast on a phone with no login.",
      "Download the QR or table-tent PNG for tables, counters and takeaway bags; update the menu file anytime without reprinting.",
    ],
    useCases: [
      "Restaurants and cafes that change prices or specials often.",
      "Cloud kitchens and takeaway counters with no printed menu to hand out.",
      "Hotels and food courts linking each table to the current menu.",
    ],
  },
  "instagram-qr-generator": {
    steps: [
      "Enter your Instagram username exactly as it appears on your profile.",
      "Check the preview opens your profile, then style the code to match your brand if you are on Pro.",
      "Download the PNG or SVG for packaging, posters and your shop counter.",
    ],
    useCases: [
      "Packaging and inserts that convert buyers into followers.",
      "Market stalls, pop-ups and exhibitions where people discover you offline.",
      "Business cards and flyers for creators, salons and boutiques.",
    ],
  },
  "social-qr-generator": {
    steps: [
      "Pick the platform: YouTube, X, LinkedIn, Facebook, Telegram or GitHub.",
      "Enter your handle; the tool builds the canonical profile link for that platform.",
      "Download the PNG or SVG and test-scan it to land on the right profile.",
    ],
    useCases: [
      "One printed code per platform for stalls, cards and packaging.",
      "Speakers and creators sending an audience to the channel that matters most.",
      "Shops growing a YouTube or Telegram following from in-store footfall.",
    ],
  },
  "pdf-qr-generator": {
    steps: [
      "Host your PDF where it has a stable link (Drive, your site or a file host) and set sharing to anyone with the link.",
      "Paste that link here; the tool encodes the link, it does not upload your file.",
      "Download the QR and test it on a phone that is not signed in to your account.",
    ],
    useCases: [
      "Brochures, price lists and catalogues shared without email attachments.",
      "Manuals and warranty cards linked from the product box.",
      "Event programmes, menus and reports updated by replacing one file.",
    ],
  },
  "bulk-qr-generator": {
    steps: [
      "Paste your list of links or labels, or load a small CSV file.",
      "Check the generated codes and labels before downloading anything.",
      "Download the printable labelled sheet, or each code as an individual PNG for your own layout.",
    ],
    useCases: [
      "Asset, shelf and inventory labels in one sitting instead of one by one.",
      "Campaign codes for many locations, tables or products at once.",
      "Event badges and table numbers that each point somewhere different.",
    ],
  },
  "qr-poster-maker": {
    steps: [
      "Add your headline and the link, review page or payment code the poster should carry.",
      "Check the layout at reading distance: headline first, code large enough to scan from a step back.",
      "Download the poster PNG and print it for the window, counter or notice board.",
    ],
    useCases: [
      "Shop windows asking for reviews, follows or UPI payments.",
      "Event and class posters where the scan is the registration step.",
      "Notice boards and lifts in housing societies and offices.",
    ],
  },
  "business-card-qr-generator": {
    steps: [
      "Enter your name, role, phone, email and company as they should appear on the card.",
      "Check the card preview; the QR carries a vCard so phones save your contact in one tap.",
      "Download the finished card PNG for print, or the .vcf file to share digitally.",
    ],
    useCases: [
      "Cards that still work when the other person never types your number in.",
      "Founders, freelancers and sales teams meeting people weekly.",
      "A digital backup of your card for WhatsApp and email.",
    ],
  },
  "event-qr-generator": {
    steps: [
      "Enter the event title, date, time, venue and any notes guests need.",
      "Check the summary; scanning offers to save the event to the guest's calendar.",
      "Download the PNG or SVG for invites and posters, or the .ics file for email.",
    ],
    useCases: [
      "Wedding, birthday and housewarming invites that land in calendars.",
      "Meetups, workshops and classes reducing no-shows.",
      "Posters for public events where the date is the detail people forget.",
    ],
  },
  "email-qr-generator": {
    steps: [
      "Enter the recipient email, then a subject and message if you want them pre-filled.",
      "Preview the code; scanning opens the visitor's mail app with the draft ready.",
      "Download the PNG or SVG for packaging, manuals and support cards.",
    ],
    useCases: [
      "Support and warranty cards that start an email with the right subject.",
      "Feedback and enquiry points where a form is too much friction.",
      "Job and vendor applications from a printed notice.",
    ],
  },
  "phone-qr-generator": {
    steps: [
      "Enter the phone number with country code, exactly as it should be dialled.",
      "Check the preview; scanning opens the dialler with the number filled in.",
      "Download the PNG or SVG for boards, vehicles, cards and packaging.",
    ],
    useCases: [
      "Service businesses where the call is the booking: repairs, salons, clinics.",
      "Delivery and support numbers on boxes and invoices.",
      "For-sale boards and listings with no dialling mistakes.",
    ],
  },
  "location-qr-generator": {
    steps: [
      "Paste your maps link or place details for the exact spot.",
      "Preview the code and confirm it opens the right pin, not a nearby lookalike.",
      "Download the PNG or SVG for invites, packaging and directions cards.",
    ],
    useCases: [
      "Wedding and event invites that end the where-is-it phone calls.",
      "Shop and clinic directions on flyers and packaging.",
      "Pickup points and site visits for deliveries and services.",
    ],
  },
  "text-qr-generator": {
    steps: [
      "Type the short text: a note, code, serial number or instruction.",
      "Keep it brief; shorter text makes a simpler code that scans from further away.",
      "Download the PNG or SVG; the text shows on the phone with no website or signal needed.",
    ],
    useCases: [
      "Labels carrying serial numbers, batch codes or care instructions.",
      "Notes on equipment, files and storage boxes.",
      "Offline information at sites with poor connectivity.",
    ],
  },
  "gst-calculator": {
    steps: [
      "Choose whether to add GST to a base price or extract it from a GST-inclusive total.",
      "Enter the amount and pick a slab (5, 12, 18, 28%) or type a custom rate.",
      "Read the base, GST and total with the CGST/SGST split, then copy the result for your bill or quote.",
    ],
    useCases: [
      "Quoting a client the tax-inclusive price without spreadsheet math.",
      "Checking how much GST sits inside a supplier's inclusive rate.",
      "Splitting CGST and SGST for an intra-state invoice.",
    ],
  },
  "emi-calculator": {
    steps: [
      "Enter the loan amount, annual interest rate and tenure in months or years.",
      "Adjust the numbers to compare offers; the EMI updates as you type.",
      "Check total interest and total payable, not just the monthly figure, before you decide.",
    ],
    useCases: [
      "Comparing bank, NBFC and dealer finance offers on the same loan.",
      "Seeing what a longer tenure really costs in total interest.",
      "Planning a bike, phone or home-loan budget around a monthly number.",
    ],
  },
  "discount-calculator": {
    steps: [
      "Enter the original price and the discount percentage.",
      "Read the final price and the amount saved instantly.",
      "Copy the result for a sale tag, quote or message; stack a second discount by running it again on the reduced price.",
    ],
    useCases: [
      "Sale pricing for a shop, stall or online listing.",
      "Checking a coupon or festive offer before you announce it.",
      "Verifying the price a customer should actually pay at billing.",
    ],
  },
  "hashtag-generator": {
    steps: [
      "Enter your topic or niche and the kind of post you are publishing.",
      "Pick the relevant tags and drop the ones that do not fit your content.",
      "Copy the set into your caption; a focused set beats thirty generic tags.",
    ],
    useCases: [
      "Reels and posts that need discoverability without an hour of research.",
      "A consistent tag set for a series, challenge or campaign.",
      "Pairing with the bio generator for a full profile refresh.",
    ],
  },
  "qr-safety-checker": {
    steps: [
      "Paste the link a QR code points to, or the decoded text from a scan.",
      "Read the checks: lookalike domains, shorteners, odd characters and pressure tactics in the URL.",
      "Decide before opening anything; this is a heuristic preview, not a safety guarantee.",
    ],
    useCases: [
      "Checking a payment or parking QR before you trust it with money.",
      "Verifying codes on posters, parcels and messages from strangers.",
      "Teaching family members what a suspicious link looks like.",
    ],
  },
  "youtube-qr-generator": {
    steps: [
      "Type your @handle, or paste a channel, video, Shorts or playlist link.",
      "Use the Test button to confirm it opens the right page, then style the code.",
      "Download PNG for screens or SVG for print and scan-test before publishing.",
    ],
    useCases: [
      "Packaging, posters and shop boards that turn buyers into subscribers.",
      "Video outros, slides and stream overlays where viewers scan instead of searching.",
      "Event banners and merch pointing to a launch video or playlist.",
    ],
  },
  "linkedin-qr-generator": {
    steps: [
      "Enter your username, or paste your profile, company or school page link.",
      "Check the Test link opens the right page, then pick colours and a frame.",
      "Download and add it to your card, badge or resume, then scan-test it.",
    ],
    useCases: [
      "Visiting cards and conference badges that replace typing long profile URLs.",
      "Resumes and proposals linking to your full work history.",
      "Office reception and job-fair banners pointing to the company page.",
    ],
  },
  "telegram-qr-generator": {
    steps: [
      "Enter your public @username or channel name.",
      "Confirm the preview shows t.me/yourname, then style the code.",
      "Download PNG or SVG for posters, packaging and boards.",
    ],
    useCases: [
      "Community and class channels promoted on posters and notice boards.",
      "Shop boards moving customers to a Telegram offers channel.",
      "Event banners and packaging inserts growing a broadcast channel.",
    ],
  },
  "facebook-qr-generator": {
    steps: [
      "Enter your Page username or paste the Page link.",
      "Use Test to confirm it opens your Page, then style the code.",
      "Download and print it on boards, bills and packaging.",
    ],
    useCases: [
      "Shop counters and boards converting walk-ins into Page followers.",
      "Packaging and delivery boxes keeping buyers connected after purchase.",
      "Event and exhibition banners linking to the Page for updates.",
    ],
  },
  "x-qr-generator": {
    steps: [
      "Type your handle, with or without @.",
      "Check the preview shows x.com/yourhandle, then style the code.",
      "Download PNG for screens or SVG for print.",
    ],
    useCases: [
      "Conference slides and speaker banners linking to your profile.",
      "Packaging and posters for brands active on X.",
      "Event backdrops and merch turning viewers into followers.",
    ],
  },
  "tiktok-qr-generator": {
    steps: [
      "Enter your username, or paste a profile or video link.",
      "Confirm the Test link opens the right page, then style the code.",
      "Download and print on packaging, posters and boards.",
    ],
    useCases: [
      "Packaging and inserts sending buyers to your profile.",
      "Shop boards and salon mirrors growing a local following.",
      "Posters promoting one launch or offer video.",
    ],
  },
  "discord-qr-generator": {
    steps: [
      "Create a never-expiring invite in Discord and copy it.",
      "Paste the invite link or code here and check the preview.",
      "Download the QR for posters, overlays and packaging.",
    ],
    useCases: [
      "Gaming cafes, clubs and college societies recruiting members.",
      "Stream overlays and video outros moving viewers into the server.",
      "Product packaging building a user community.",
    ],
  },
  "reddit-qr-generator": {
    steps: [
      "Type r/community or u/username, or paste the link.",
      "Check the preview destination, then style the code.",
      "Download PNG or SVG and scan-test before printing.",
    ],
    useCases: [
      "Meetup and conference banners growing a subreddit.",
      "Packaging inserts inviting buyers into a support community.",
      "Slides and posters linking to a discussion thread home.",
    ],
  },
  "pinterest-qr-generator": {
    steps: [
      "Enter your username, or paste a board link.",
      "Confirm the destination with Test, then style the code.",
      "Download and add it to cards, packaging and boards.",
    ],
    useCases: [
      "Wedding and event planners sharing idea boards.",
      "Home, decor and recipe brands on packaging and inserts.",
      "Retail displays linking to styled product collections.",
    ],
  },
  "sms-qr-generator": {
    steps: [
      "Enter the number with country code.",
      "Add a short pre-filled message, or tap a preset and edit it.",
      "Download the QR and test-scan it on your own phone before printing.",
    ],
    useCases: [
      "Feedback and review requests on bills and table tents.",
      "Event RSVPs on invitation cards.",
      "Bookings and enquiries where customers prefer plain SMS.",
    ],
  },
  "spotify-qr-generator": {
    steps: [
      "Copy the share link from Spotify and paste it here.",
      "Check the preview shows the right release type, then style the code.",
      "Download SVG for posters and merch, PNG for social posts.",
    ],
    useCases: [
      "Album and single launch posters, flyers and merch.",
      "Cafe and gym playlist boards customers can save.",
      "Podcast promotion on packaging, cards and event banners.",
    ],
  },
  "apple-music-qr-generator": {
    steps: [
      "Copy the share link from Apple Music and paste it.",
      "Confirm the destination type in the preview, then style the code.",
      "Download and print with your other streaming codes.",
    ],
    useCases: [
      "Release posters and merch for Apple Music listeners.",
      "Artist cards and press kits linking to the catalogue.",
      "Playlist promotion in stores, cafes and studios.",
    ],
  },
  "soundcloud-qr-generator": {
    steps: [
      "Enter your username, or paste a track link.",
      "Check the destination, then style the code.",
      "Download SVG for gig posters and PNG for posts.",
    ],
    useCases: [
      "Gig and club posters linking to the latest mix.",
      "DJ and producer cards that play instead of describe.",
      "Studio and rehearsal-space walls showcasing work.",
    ],
  },
  "twitch-qr-generator": {
    steps: [
      "Type your channel name.",
      "Confirm the preview shows twitch.tv/yourchannel, then style it.",
      "Download for overlays, posters and merch.",
    ],
    useCases: [
      "Stream overlays and starting-soon screens.",
      "Gaming event and cafe banners growing the channel.",
      "Merch and packaging for streamer brands.",
    ],
  },
  "google-maps-qr-generator": {
    steps: [
      "Type your place name and area, or paste coordinates or a Maps link.",
      "Use Test to confirm Maps lands on the right place.",
      "Download and print on boards, bills, invitations and packaging.",
    ],
    useCases: [
      "Shop boards, bills and packaging with get-directions built in.",
      "Wedding and event invitations guiding guests to the venue.",
      "Property and site-visit boards for real estate.",
    ],
  },
  "google-forms-qr-generator": {
    steps: [
      "In Google Forms, open Send and copy the responder link.",
      "Paste it here and confirm the preview, then style the code.",
      "Download and print for desks, classrooms and events.",
    ],
    useCases: [
      "Feedback and satisfaction surveys at counters and exits.",
      "Event, class and workshop registrations.",
      "Order, booking and enquiry forms on packaging and boards.",
    ],
  },
  "google-meet-qr-generator": {
    steps: [
      "Paste the Meet link or type the meeting code.",
      "Check the preview code matches your invitation.",
      "Download and print on agendas, boards and doors.",
    ],
    useCases: [
      "Classroom boards for hybrid classes and doubt sessions.",
      "Office meeting-room doors and printed agendas.",
      "Webinar and workshop banners with one-scan joining.",
    ],
  },
  "google-drive-qr-generator": {
    steps: [
      "Set the file to anyone-with-the-link, then copy the sharing link.",
      "Paste it here and confirm the file type in the preview.",
      "Download and print on handouts, boards and packaging.",
    ],
    useCases: [
      "Class handouts and training material without long URLs.",
      "Price lists, catalogues and menus that update in Drive.",
      "Event photo folders shared on banners and thank-you cards.",
    ],
  },
  "zoom-qr-generator": {
    steps: [
      "Copy the join link from your Zoom invitation.",
      "Paste it here and check the meeting ID in the preview.",
      "Download and print on agendas, posters and boards.",
    ],
    useCases: [
      "Webinar and workshop posters with one-scan joining.",
      "Classroom and coaching boards for hybrid sessions.",
      "Office meeting-room doors and printed agendas.",
    ],
  },
  "calendly-qr-generator": {
    steps: [
      "Enter your username, or paste the event-type link.",
      "Confirm the destination with Test, then style the code.",
      "Download for cards, proposals and boards.",
    ],
    useCases: [
      "Consultant, coach and freelancer visiting cards.",
      "Clinic, salon and studio boards for appointment booking.",
      "Conference banners converting conversations into booked calls.",
    ],
  },
  "notion-qr-generator": {
    steps: [
      "Publish the Notion page to the web and copy its link.",
      "Paste it here and confirm the destination.",
      "Download and print on boards, handouts and packaging.",
    ],
    useCases: [
      "Menus, price lists and handbooks that update in Notion.",
      "Portfolios and case-study pages on cards and proposals.",
      "Event guides and FAQs on banners and badges.",
    ],
  },
  "paypal-qr-generator": {
    steps: [
      "Enter your PayPal.Me username.",
      "Add a fixed amount for set prices, or leave it open.",
      "Download and print on invoices, packaging and stalls; test with a small payment.",
    ],
    useCases: [
      "Freelancer invoices for international clients.",
      "Market stalls and pop-ups taking card-backed payments.",
      "Tip jars and creator support on posters and streams.",
    ],
  },
  "razorpay-qr-generator": {
    steps: [
      "Create a Payment Link in Razorpay Dashboard and copy it.",
      "Paste the rzp.io link here and check the preview.",
      "Download and print; run one small test payment end to end.",
    ],
    useCases: [
      "Course, event and service fees with card and EMI options.",
      "Invoices and quotations with pay-now built in.",
      "Pop-ups and exhibitions taking card payments without a machine.",
    ],
  },
  "amazon-storefront-qr-generator": {
    steps: [
      "Copy your storefront or product link from Amazon.",
      "Paste it here; tracking parameters are removed automatically.",
      "Download and print on packaging, inserts and boards.",
    ],
    useCases: [
      "Packaging inserts driving repeat orders to the storefront.",
      "Exhibition and retail displays linking to the full range.",
      "Thank-you cards pointing to related products.",
    ],
  },
  "shopify-store-qr-generator": {
    steps: [
      "Enter your store address, with a collection path if you like.",
      "Confirm the destination with Test, then style the code.",
      "Download and print on boxes, inserts and boards.",
    ],
    useCases: [
      "Shipping boxes and inserts driving repeat purchases.",
      "Retail counters bridging offline shoppers to the full catalogue.",
      "Market stalls and pop-ups with limited display stock.",
    ],
  },
  "crypto-wallet-qr-generator": {
    steps: [
      "Paste your Bitcoin or Ethereum receiving address.",
      "Add a fixed amount for set prices, or leave it open.",
      "Download, print, and verify with one small test transfer.",
    ],
    useCases: [
      "Creator tip jars on streams, posters and profiles.",
      "Merchants and freelancers accepting BTC or ETH.",
      "Donation boards for communities and causes.",
    ],
  },
  "tripadvisor-qr-generator": {
    steps: [
      "Copy your listing link from Tripadvisor.",
      "Paste it here and confirm the destination.",
      "Download and print on table tents, bills and room cards.",
    ],
    useCases: [
      "Restaurant tables and bills at the happiest moment.",
      "Hotel reception and in-room cards for guest reviews.",
      "Tour and attraction desks collecting traveller feedback.",
    ],
  },
  "zomato-qr-generator": {
    steps: [
      "Copy your restaurant link from Zomato.",
      "Paste it here and check the city and name in the preview.",
      "Download and print on packaging, boards and bills.",
    ],
    useCases: [
      "Delivery boxes turning one order into the next.",
      "Shop boards for passers-by who prefer ordering in.",
      "Bills and table tents collecting ratings after the meal.",
    ],
  },
  "airbnb-qr-generator": {
    steps: [
      "Copy your listing link, or note the numeric ID.",
      "Paste it here and confirm the listing number.",
      "Download and print on boards, cards and guides.",
    ],
    useCases: [
      "Property boards and welcome cards for repeat guests.",
      "Local cafe and guide partnerships recommending your stay.",
      "Experience hosts promoting tours at partner venues.",
    ],
  },
  "google-play-qr-generator": {
    steps: [
      "Paste the Play Store link or type the package name.",
      "Confirm the package name in the preview matches your app.",
      "Download and print on packaging, posters and receipts.",
    ],
    useCases: [
      "Product packaging onboarding buyers into the app.",
      "Store counters and receipts promoting app-only offers.",
      "Event banners and demo stands driving installs.",
    ],
  },
  "app-store-qr-generator": {
    steps: [
      "Copy your app's App Store link.",
      "Paste it here and confirm the app ID in the preview.",
      "Download and print on packaging, posters and receipts.",
    ],
    useCases: [
      "Packaging onboarding iPhone buyers into the app.",
      "Premium retail counters and receipts.",
      "Event and demo stands driving iOS installs.",
    ],
  },
  "github-qr-generator": {
    steps: [
      "Type your username or owner/repository.",
      "Check the destination in the preview, then style the code.",
      "Download for resumes, slides and posters.",
    ],
    useCases: [
      "Resumes and visiting cards for developers.",
      "Hackathon and conference demo banners.",
      "Open-source project stickers, posters and swag.",
    ],
  },
  "image-qr-generator": {
    steps: [
      "Host the image publicly and copy its direct link.",
      "Paste it here; the file extension is checked.",
      "Download and print, then scan-test that the image opens full-screen.",
    ],
    useCases: [
      "Event posters linking to the full-size artwork or lineup.",
      "Price-list and menu photos on shop boards.",
      "Product packaging linking to a size chart or lookbook image.",
    ],
  },
  "secret-message-qr-generator": {
    steps: [
      "Write the message, or tap an occasion preset and personalise it.",
      "Keep it short so the code stays simple and scannable.",
      "Download and print inside the card, on the gift, or at each hunt stop.",
    ],
    useCases: [
      "Birthday, anniversary and thank-you cards with a hidden note.",
      "Treasure hunts and classroom activities with clue codes.",
      "Gift tags and packaging with a surprise message.",
    ],
  },
  "snapchat-qr-generator": {
    steps: [
      "Type your Snapchat username, with or without the @.",
      "Check the add-friend destination in the preview, then style the code.",
      "Download and print on posters, packaging and boards.",
    ],
    useCases: [
      "Campus and event posters growing a Snapchat following.",
      "Packaging inserts for youth-focused brands.",
      "Shop boards where customers add you for offers.",
    ],
  },
  "line-qr-generator": {
    steps: [
      "Type your LINE ID, or your @ official account ID.",
      "Confirm the add-friend destination in the preview.",
      "Download and print at the counter or on packaging.",
    ],
    useCases: [
      "Shops and clinics whose customers chat on LINE.",
      "Official accounts growing their friend list offline.",
      "Delivery and support desks offering a chat option.",
    ],
  },
  "gmail-qr-generator": {
    steps: [
      "Enter the address messages should go to, and an optional subject.",
      "Remember scanners must be signed in to Gmail for compose to open.",
      "Download and print where your audience already uses Gmail.",
    ],
    useCases: [
      "Support desks pre-addressing feedback mail.",
      "Event boards collecting questions by email.",
      "Business cards for Gmail-first audiences.",
    ],
  },
  "facetime-qr-generator": {
    steps: [
      "Enter your Apple ID email or phone number with country code.",
      "Check the preview shows the right FaceTime destination.",
      "Download and print for Apple-device audiences.",
    ],
    useCases: [
      "Family cards for grandparents on iPad.",
      "Premium support desks offering video calls.",
      "Creators taking FaceTime calls from fans.",
    ],
  },
  "linktree-qr-generator": {
    steps: [
      "Type your Linktree username.",
      "Confirm the page in the preview, then style the code.",
      "Download for packaging, posters and cards.",
    ],
    useCases: [
      "Creator packaging pointing at every link.",
      "Market stalls linking shop, socials and booking.",
      "Podcast and video outro cards.",
    ],
  },
  "mp3-audio-qr-generator": {
    steps: [
      "Host the audio file publicly and copy its direct link.",
      "Paste it here; the file extension is checked.",
      "Download, print, and scan-test that playback starts.",
    ],
    useCases: [
      "Museum and tour audio guides.",
      "Album and mixtape download cards.",
      "Voice-note greetings inside gift cards.",
    ],
  },
  "google-docs-qr-generator": {
    steps: [
      "Set the Doc sharing to anyone with the link.",
      "Paste the share link; it is cleaned to the view page.",
      "Download and print on handouts and boards.",
    ],
    useCases: [
      "Classroom handouts linking to live notes.",
      "Office boards linking to shared SOPs.",
      "Event programmes linking to speaker docs.",
    ],
  },
  "google-slides-qr-generator": {
    steps: [
      "Set the deck sharing to anyone with the link.",
      "Paste the share link; it is cleaned to the view page.",
      "Show the QR on your final slide and printouts.",
    ],
    useCases: [
      "Conference talks sharing slides instantly.",
      "Sales meetings leaving the deck behind.",
      "Training sessions with follow-along decks.",
    ],
  },
  "mecard-qr-generator": {
    steps: [
      "Enter the name, then phone, email, organisation or website.",
      "Keep fields short so the code stays easy to scan.",
      "Download for cards, badges and stickers.",
    ],
    useCases: [
      "Visiting cards for older-phone audiences.",
      "Conference badges that save in one scan.",
      "Shop counters sharing a save-our-number card.",
    ],
  },
  "canva-qr-generator": {
    steps: [
      "Set the design link to public view in Canva.",
      "Paste the full canva.com/design link here.",
      "Download and print, then scan-test the view page.",
    ],
    useCases: [
      "Cafe menus designed in Canva.",
      "Event invitations linking to the full design.",
      "Price lists and lookbooks on shop boards.",
    ],
  },
  "booking-form-qr-generator": {
    steps: [
      "Sign in and open Hosted pages in your dashboard.",
      "Pick the booking type, list services and publish.",
      "Download the QR and print it at the counter.",
    ],
    useCases: [
      "Salons and spas taking appointment requests.",
      "Clinics and studios collecting slot requests.",
      "Tutors and consultants booking intro calls.",
    ],
  },
  "etsy-qr-generator": {
    steps: [
      "Type your shop name, or paste a listing link.",
      "Confirm the shop or listing in the preview.",
      "Download for packaging inserts and stall boards.",
    ],
    useCases: [
      "Packaging inserts driving repeat orders.",
      "Craft-fair stalls linking to the full range.",
      "Thank-you cards with a shop shortcut.",
    ],
  },
  "pix-qr-generator": {
    steps: [
      "Enter your Pix key and the receiver name and city.",
      "Fix an amount in reais, or leave it open.",
      "Download, print, and test with your banking app.",
    ],
    useCases: [
      "Brazilian shops and market stalls taking Pix.",
      "Freelancers invoicing with a fixed amount.",
      "Donation boards with an open amount.",
    ],
  },
  "coupon-qr-generator": {
    steps: [
      "Sign in and open Hosted pages in your dashboard.",
      "Pick the offers type and add codes, validity and terms.",
      "Download the QR for bills, packaging and boards.",
    ],
    useCases: [
      "Bills carrying a return-visit coupon.",
      "Packaging with a first-order offer.",
      "Shop boards rotating weekly deals.",
    ],
  },
  "booking-com-qr-generator": {
    steps: [
      "Copy your full Booking.com property link.",
      "Paste it here and confirm the property slug.",
      "Download for welcome cards and partner boards.",
    ],
    useCases: [
      "Welcome cards encouraging direct rebooking.",
      "Partner cafes recommending your stay.",
      "Local guides listing where to sleep.",
    ],
  },
  "feedback-qr-generator": {
    steps: [
      "Sign in and open Hosted pages in your dashboard.",
      "Pick the feedback type and publish your form.",
      "Download the QR for bills and table tents.",
    ],
    useCases: [
      "Restaurants collecting ratings after the meal.",
      "Shops catching complaints before public reviews.",
      "Events gathering attendee feedback.",
    ],
  },
  "app-download-qr-generator": {
    steps: [
      "Paste your Google Play link or package name.",
      "Paste your App Store link; both are validated.",
      "Style once, then download each QR for print.",
    ],
    useCases: [
      "Packaging onboarding buyers into the app.",
      "Posters with Android and iPhone codes side by side.",
      "Receipts promoting app-only offers.",
    ],
  },
  "rickroll-qr-generator": {
    steps: [
      "Tap the preset, or paste any YouTube watch link.",
      "Style the code like it means business.",
      "Print it where the joke lands best.",
    ],
    useCases: [
      "Birthday cards with a musical surprise.",
      "Office posters and classroom hunts.",
      "Gift tags that never give you up.",
    ],
  },
  "video-qr-generator": {
    steps: [
      "Paste a public HTTPS video link (YouTube, Vimeo, or hosted MP4).",
      "Pick a framed QR preset and check the preview.",
      "Download PNG and test-scan on a phone before printing.",
    ],
    useCases: [
      "Product unboxing and setup tutorials.",
      "Event recap videos on printed flyers.",
      "Restaurant dish preparation reels.",
    ],
  },
  "event-ticket-qr-generator": {
    steps: [
      "Paste your event ticket, pass, or RSVP HTTPS URL.",
      "Choose a high-contrast frame preset.",
      "Download and test-scan before sending or printing.",
    ],
    useCases: [
      "Workshop and meetup check-in passes.",
      "Wedding and party RSVP invitations.",
      "Community event entry flyers.",
    ],
  },
  "loyalty-qr-generator": {
    steps: [
      "Paste your rewards program or digital stamp card HTTPS link.",
      "Pick a bold framed preset for counter visibility.",
      "Print and place beside your checkout standee.",
    ],
    useCases: [
      "Cafe and bakery repeat-visit rewards.",
      "Salon and spa membership signups.",
      "Retail store loyalty opt-ins.",
    ],
  },
  "file-qr-generator": {
    steps: [
      "Paste a public HTTPS download link for your file.",
      "Customize colors and frame label.",
      "Download PNG and verify it opens cleanly on mobile.",
    ],
    useCases: [
      "Brochures, catalogs, and rate cards.",
      "Instruction manuals on product packaging.",
      "Event handouts and downloadable PDFs.",
    ],
  },
};

export function ToolGuide({ toolId }: { toolId: ToolSlug }) {
  const guide = GUIDE[toolId];
  const tool = getToolById(toolId);
  if (!guide || !tool) return null;

  return (
    <section
      aria-label={`How to use the ${tool.name}`}
      className="mt-12 rounded-2xl border border-[#E4DEFF] bg-white p-5 shadow-sm sm:p-6 lg:p-8 [font-family:'Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]"
    >
      {/* Structured data mirrors the steps and FAQs rendered below, so
          every tool page carries HowTo (and FAQPage where shown) schema
          without duplicating this content in the catalog head. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            howToJsonLd(`How to use the ${tool.name}`, [...guide.steps], tool.href),
          ).replace(/</g, "\\u003c"),
        }}
      />
      {guide.faqs && guide.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd(guide.faqs)).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
        <div>
          <h2 className="text-balance text-2xl font-black tracking-tight text-[#17142B]">
            How it works
          </h2>
          <ol className="mt-5 space-y-4">
            {guide.steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5738F5] text-sm font-black text-white"
                >
                  {i + 1}
                </span>
                <p className="pt-1 text-sm font-medium leading-relaxed text-[#4B4566]">{step}</p>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="text-balance text-2xl font-black tracking-tight text-[#17142B]">
            Where it helps
          </h2>
          <ul className="mt-5 space-y-4">
            {guide.useCases.map((useCase) => (
              <li key={useCase} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEEAFE] text-[#4328D9]"
                >
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                </span>
                <p className="pt-1 text-sm font-medium leading-relaxed text-[#4B4566]">{useCase}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {guide.faqs && guide.faqs.length > 0 && (
        <div className="mt-8 border-t border-[#E4DEFF] pt-8 lg:mt-10">
          <h2 className="text-balance text-2xl font-black tracking-tight text-[#17142B]">
            Frequently asked questions
          </h2>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {guide.faqs.map((faq) => (
              <div key={faq.q} className="rounded-2xl border border-[#E4DEFF] bg-[#F4F1FF] p-5">
                <h3 className="text-base font-extrabold leading-snug tracking-tight text-[#17142B]">
                  {faq.q}
                </h3>
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#4B4566]">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
