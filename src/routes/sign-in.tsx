import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/auth/SignInForm";

export const Route = createFileRoute("/sign-in")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
      { title: "Sign In to Your Creator Page | QRslice" },
      {
        name: "description",
        content:
          "Sign in to your QRslice dashboard to manage dynamic QR codes, links, media, and direct UPI payments.",
      },
      { property: "og:title", content: "Sign In to Your Creator Page | QRslice" },
      {
        property: "og:description",
        content:
          "Sign in to your QRslice dashboard to manage dynamic QR codes, links, media, and direct UPI payments.",
      },
    ],
  }),
  component: SignIn,
});

export function SignIn() {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your QRslice page, links, and QR codes."
      footer={
        <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm text-[#52525B]">
          <span>New to QRslice?</span>
          <Link
            to="/sign-up"
            className="rounded px-1 py-1 font-bold text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]"
          >
            Create an account
          </Link>
        </div>
      }
    >
      <SignInForm />
    </AuthShell>
  );
}
