import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseLinkedIn } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/linkedin-qr-generator")({
  head: () => buildToolHead("linkedin-qr-generator"),
  component: LinkedinQrGeneratorPage,
});

function LinkedinQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "linkedin-qr-generator",
        title: "LinkedIn QR Code Generator",
        subtitle:
          "Create a QR code that opens your LinkedIn profile, company or school page. Ideal for visiting cards, conference badges, resumes and office reception desks.",
        frameText: "SCAN TO CONNECT",
        inputLabel: "LinkedIn username or page link",
        placeholder: "yourname or linkedin.com/in/yourname",
        hint: "Just the username after linkedin.com/in/, or paste a profile, company or school page link.",
        invalidMessage: "Enter your LinkedIn username and your QR code will appear here.",
        copyNoun: "LinkedIn link",
        fileNamePrefix: "qrslice-linkedin-qr",
        conversionContext: "LinkedIn profile",
        faq: {
          q: "Profile link or company page link - which should I print?",
          a: "Print your personal profile on cards and resumes, and the company page on office signage, brochures and job-fair banners. Both work here; the tool detects which one you pasted. QRslice is not affiliated with LinkedIn or Microsoft.",
        },
        parse: (raw) => parseLinkedIn(raw),
      }}
    />
  );
}
