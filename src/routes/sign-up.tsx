import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/AuthShell";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { SignupWizardStepper } from "@/components/auth/SignupWizardStepper";

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
      { title: "Create Your Free Creator Page | QRslice" },
      {
        name: "description",
        content:
          "Claim your free QRslice link. Combine all your links, videos, and direct UPI payments under one dynamic QR code.",
      },
      { property: "og:title", content: "Create Your Free Creator Page | QRslice" },
      {
        property: "og:description",
        content:
          "Claim your free QRslice link. Combine all your links, videos, and direct UPI payments under one dynamic QR code.",
      },
    ],
  }),
  component: SignUp,
});

export function SignUp() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Create your QRslice page, links, and QR codes."
      footer={
        <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm text-[#52525B]">
          <span>Already have an account?</span>
          <Link
            to="/sign-in"
            className="rounded px-1 py-1 font-bold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Sign in
          </Link>
        </div>
      }
    >
      <SignupWizardStepper currentStep="account" />
      <SignUpForm />
    </AuthShell>
  );
}
