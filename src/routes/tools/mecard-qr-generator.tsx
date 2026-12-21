import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseMeCard } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/mecard-qr-generator")({
  head: () => buildToolHead("mecard-qr-generator"),
  component: MecardQrGeneratorPage,
});

function MecardQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "mecard-qr-generator",
        title: "MeCard QR Code Generator",
        subtitle:
          "Create a compact MeCard contact QR with name, phone, email, organisation and website that saves in one scan.",
        frameText: "SCAN TO SAVE CONTACT",
        inputLabel: "Contact name",
        placeholder: "Asha Rao",
        hint: "Add at least a phone, email or website below, or the saved contact will be just a name.",
        invalidMessage: "Enter the contact name and your QR code will appear here.",
        copyNoun: "MeCard payload",
        fileNamePrefix: "qrslice-mecard-qr",
        conversionContext: "MeCard contact",
        faq: {
          q: "MeCard or vCard?",
          a: "MeCard is the compact format older phones and many Japanese scanners read natively, with fewer fields. vCard carries richer details like job title and address. When in doubt, print the vCard version.",
        },
        secondary: {
          label: "Phone number",
          placeholder: "+91 98765 43210",
          hint: "With country code, exactly as it should save.",
        },
        extraFields: [
          {
            key: "email",
            label: "Email (optional)",
            placeholder: "asha@yourshop.com",
            hint: "Saved with the contact.",
          },
          {
            key: "org",
            label: "Organisation (optional)",
            placeholder: "Your Studio",
            hint: "Company or shop name.",
          },
          {
            key: "url",
            label: "Website (optional)",
            placeholder: "https://yourshop.com",
            hint: "Full link, including https://.",
          },
        ],
        parse: (raw, secondary, extras) => parseMeCard(raw, secondary, extras),
      }}
    />
  );
}
