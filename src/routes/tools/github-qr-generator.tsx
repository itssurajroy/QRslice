import { createFileRoute } from "@tanstack/react-router";
import { buildToolHead } from "@/lib/tools-catalog";
import { parseGitHub } from "@/lib/qr-link-parsers";
import { LinkQrToolPage } from "@/components/tools/LinkQrToolPage";

export const Route = createFileRoute("/tools/github-qr-generator")({
  head: () => buildToolHead("github-qr-generator"),
  component: GithubQrGeneratorPage,
});

function GithubQrGeneratorPage() {
  return (
    <LinkQrToolPage
      config={{
        slug: "github-qr-generator",
        title: "GitHub QR Code Generator",
        subtitle:
          "Create a QR code for your GitHub profile or a repository. Add it to resumes, conference slides, hackathon banners and project posters.",
        frameText: "SCAN TO VIEW THE CODE",
        inputLabel: "GitHub username or owner/repository",
        placeholder: "yourname or yourname/your-project",
        hint: "Write username or owner/repository, or paste the GitHub link.",
        invalidMessage: "Enter your GitHub username and your QR code will appear here.",
        copyNoun: "GitHub link",
        fileNamePrefix: "qrslice-github-qr",
        conversionContext: "GitHub profile",
        faq: {
          q: "Profile or repository - which belongs on a resume?",
          a: "Link the profile on resumes and cards so recruiters see everything, and link a specific repository on project posters and demo slides. QRslice is not affiliated with GitHub or Microsoft.",
        },
        parse: (raw) => parseGitHub(raw),
      }}
    />
  );
}
