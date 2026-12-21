import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGoogleForms } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/google-forms-qr-generator")({
  head: () => buildToolHead("google-forms-qr-generator"),
  component: GoogleFormsQrGeneratorPage,
});

function GoogleFormsQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "google-forms-qr-generator",
        title: "Google Forms QR Code Generator",
        subtitle:
          "Create a QR code for your Google Form - feedback, registration, orders, attendance. Paste the responder link and print it wherever people should fill the form.",
        frameText: "SCAN TO FILL THE FORM",
        inputLabel: "Google Form responder link",
        placeholder: "docs.google.com/forms/d/e/.../viewform",
        hint: "Use the link from Send in Google Forms, not the editing link.",
        invalidMessage: "Paste your Google Form link and your QR code will appear here.",
        copyNoun: "Form link",
        fileNamePrefix: "qrslice-google-forms-qr",
        conversionContext: "Google Form",
        faq: {
          q: "Why was my form link rejected?",
          a: "Usually because it was the editing link, which would let anyone change your form. Open Send in Google Forms and copy the responder link (it contains /viewform or is a forms.gle link). QRslice is not affiliated with Google.",
        },
        parse: (raw) => parseGoogleForms(raw),
      }}
    />
  );
}
