import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Mail,
  Building2,
  Clock,
  Send,
  CheckCircle2,
  ShieldCheck,
  HelpCircle,
  MessageSquare,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MarketingNav, MarketingFooter } from "@/components/landing/MarketingNav";
import { submitContactMessageFn } from "@/lib/public.functions";
import { isValidEmail } from "@/lib/validation";
import { breadcrumbJsonLd, buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    buildPageHead({
      title: "Contact Us | QRslice",
      description:
        "Contact QRslice for account help, billing questions, privacy requests, or reporting abuse. Use the form and pick the category that fits.",
      path: "/contact",
      jsonLd: [
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]),
      ],
    }),
  component: ContactPage,
});

export function ContactPage() {
  const submitContact = useServerFn(submitContactMessageFn);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("support");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors: Record<string, string> = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      fieldErrors.name = "Please enter your name (at least 2 characters).";
    }
    if (!isValidEmail(cleanEmail)) {
      fieldErrors.email = "Please enter a valid email address.";
    }
    if (cleanSubject.length < 3) {
      fieldErrors.subject = "Please enter a subject (at least 3 characters).";
    }
    if (cleanMessage.length < 10) {
      fieldErrors.message = "Please enter a message of at least 10 characters.";
    }

    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitContact({
        data: {
          name: cleanName,
          email: cleanEmail,
          category,
          subject: cleanSubject,
          message: cleanMessage,
        },
      });
      setTicketId(res.ticketId);
      setSubmitted(true);
    } catch (err: unknown) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : "Unable to send your message right now. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F1FF] text-[#17142B] flex flex-col antialiased selection:bg-[#EEEAFE] selection:text-[#4328D9]">
      <MarketingNav />

      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col">
        {/* Hero Header */}
        <section className="bg-[#F4F1FF] pt-14 pb-24 md:pt-20 md:pb-28">
          <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10 text-center">
            <h1 className="text-4xl leading-[1.08] sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#17142B]">
              Contact
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4B4566] md:text-lg">
              Page, QR, billing, privacy, or copyright (DMCA) — send the form or email support@qrslice.com.
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1400px] px-6 lg:px-10 relative -mt-14 pb-16 md:-mt-16 md:pb-24 flex-1 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left Column: Contact Form */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-[#E4DEFF] bg-white p-6 sm:p-8 shadow-sm">
                <h2 className="text-2xl font-extrabold tracking-tight text-[#17142B] mb-1">
                  Send us a message
                </h2>
                <p className="text-sm text-[#4B4566] mb-6">
                  The category helps route your message.
                </p>

                {submitted ? (
                  <div
                    role="status"
                    className="rounded-xl border border-success/30 bg-success/5 p-6 text-center space-y-3"
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
                      <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-ink">Message received</h3>
                    {ticketId && (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-mono font-bold text-ink">
                        Reference: {ticketId}
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Thank you, <strong>{name}</strong>. Your message has been received
                      {ticketId ? " and a reference was created" : ""} for <strong>{email}</strong>.
                      Keep the reference above if one is shown.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2 text-xs"
                      onClick={() => {
                        setSubmitted(false);
                        setTicketId(null);
                        setSubject("");
                        setMessage("");
                        setErrors({});
                      }}
                    >
                      Send another message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {errors.form && (
                      <div
                        role="alert"
                        className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-start gap-2"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>{errors.form}</div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="name" className="text-sm font-extrabold text-[#17142B]">
                          Your Name <span className="text-destructive">*</span>
                        </label>
                        <Input
                          id="name"
                          autoComplete="name"
                          required
                          placeholder="Your full name"
                          className="h-12 rounded-full border-2 border-[#EEEAFE] px-5 font-medium focus-visible:border-[#5738F5] focus-visible:ring-[#5738F5]/25"
                          value={name}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? "name-error" : undefined}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                          }}
                        />
                        {errors.name && (
                          <p
                            id="name-error"
                            role="alert"
                            className="text-xs font-semibold text-destructive"
                          >
                            {errors.name}
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="email" className="text-sm font-extrabold text-[#17142B]">
                          Email Address <span className="text-destructive">*</span>
                        </label>
                        <Input
                          id="email"
                          autoComplete="email"
                          type="email"
                          required
                          placeholder="you@example.com"
                          className="h-12 rounded-full border-2 border-[#EEEAFE] px-5 font-medium focus-visible:border-[#5738F5] focus-visible:ring-[#5738F5]/25"
                          value={email}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={errors.email ? "email-error" : undefined}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                          }}
                        />
                        {errors.email && (
                          <p
                            id="email-error"
                            role="alert"
                            className="text-xs font-semibold text-destructive"
                          >
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="category" className="text-sm font-extrabold text-[#17142B]">
                        Inquiry Category
                      </label>
                      <select
                        id="category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="h-12 w-full rounded-full border-2 border-[#EEEAFE] bg-white px-5 text-sm font-medium text-[#17142B] focus-visible:outline-none focus-visible:border-[#5738F5] focus-visible:ring-2 focus-visible:ring-[#5738F5]/25"
                      >
                        <option value="support">General Creator Support & QR Help</option>
                        <option value="billing">Billing, Subscriptions & Invoicing</option>
                        <option value="refund">Refund Request</option>
                        <option value="grievance">
                          Privacy / Data / Copyright (DMCA) Request
                        </option>
                        <option value="copyright">Copyright or trademark report</option>
                        <option value="enterprise">Custom domain help</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="subject" className="text-sm font-extrabold text-[#17142B]">
                        Subject <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="subject"
                        required
                        placeholder="Brief summary of your inquiry..."
                        className="h-12 rounded-full border-2 border-[#EEEAFE] px-5 font-medium focus-visible:border-[#5738F5] focus-visible:ring-[#5738F5]/25"
                        value={subject}
                        aria-invalid={Boolean(errors.subject)}
                        aria-describedby={errors.subject ? "subject-error" : undefined}
                        onChange={(e) => {
                          setSubject(e.target.value);
                          if (errors.subject) setErrors((prev) => ({ ...prev, subject: "" }));
                        }}
                      />
                      {errors.subject && (
                        <p
                          id="subject-error"
                          role="alert"
                          className="text-xs font-semibold text-destructive"
                        >
                          {errors.subject}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="message" className="text-sm font-extrabold text-[#17142B]">
                        Message <span className="text-destructive">*</span>
                      </label>
                      <Textarea
                        id="message"
                        required
                        rows={5}
                        placeholder="Please provide details, error messages, or username..."
                        className="rounded-3xl border-2 border-[#EEEAFE] px-5 py-3 font-medium focus-visible:border-[#5738F5] focus-visible:ring-[#5738F5]/25"
                        value={message}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={errors.message ? "message-error" : undefined}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (errors.message) setErrors((prev) => ({ ...prev, message: "" }));
                        }}
                      />
                      {errors.message && (
                        <p
                          id="message-error"
                          role="alert"
                          className="text-xs font-semibold text-destructive"
                        >
                          {errors.message}
                        </p>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      By submitting this form, you acknowledge that QRslice processes your contact
                      details in accordance with our{" "}
                      <Link to="/privacy" className="text-primary underline">
                        Privacy Policy
                      </Link>
                      .
                    </p>

                    <Button
                      type="submit"
                      className="h-12 w-full rounded-full bg-[#5738F5] px-6 text-base font-bold text-white hover:bg-[#4328D9] sm:w-auto"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                          Send message
                        </>
                      )}
                    </Button>
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: Support & Legal Guidance */}
            <div className="lg:col-span-5 space-y-6">
              {/* Support Guidance */}
              <div className="rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#4328D9]">
                  How to reach us
                </h3>

                <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                  <p>Use the form for account help, billing, privacy, or abuse reports.</p>
                  <div className="flex items-start gap-3 pt-1">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9] shrink-0">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="text-xs">
                      <p className="font-semibold text-ink">Include your QRslice username</p>
                      <p className="text-muted-foreground mt-0.5">It helps us find your account.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Privacy & DMCA Contact Card */}
              <div className="rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAFE] text-[#4328D9]">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#17142B]">
                      Privacy &amp; DMCA contact
                    </h3>
                    <p className="text-xs text-[#4B4566]">support@qrslice.com</p>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-[#4B4566] leading-relaxed">
                  <p>
                    For privacy, data requests, or copyright/DMCA takedown notices, email{" "}
                    <a
                      href="mailto:support@qrslice.com"
                      className="font-bold text-[#4328D9] underline"
                    >
                      support@qrslice.com
                    </a>{" "}
                    or select{" "}
                    <strong className="text-[#17142B]">
                      Privacy / Data / Copyright (DMCA) Request
                    </strong>{" "}
                    in the form.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F4F1FF] p-4 text-sm space-y-1">
                  <p className="font-bold text-[#17142B] flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#4328D9]" />
                    Before you send
                  </p>
                  <p className="text-[#4B4566]">
                    For billing, add your invoice or order reference.
                  </p>
                </div>
              </div>

              {/* Quick links to policies */}
              <div className="rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#4328D9]">
                  Policies
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <Link
                    to="/terms"
                    className="group flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-[#EEEAFE] p-3.5 font-bold text-[#17142B] transition-colors duration-200 hover:bg-[#5738F5] hover:text-white focus-visible:bg-[#5738F5] focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                  >
                    <span>Terms of Service</span>
                    <FileText className="h-3.5 w-3.5 flex-none text-[#4328D9] transition-colors duration-200 group-hover:text-white group-focus-visible:text-white" />
                  </Link>
                  <Link
                    to="/privacy"
                    className="group flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-[#EEEAFE] p-3.5 font-bold text-[#17142B] transition-colors duration-200 hover:bg-[#5738F5] hover:text-white focus-visible:bg-[#5738F5] focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                  >
                    <span>Privacy Policy</span>
                    <ShieldCheck className="h-3.5 w-3.5 flex-none text-[#4328D9] transition-colors duration-200 group-hover:text-white group-focus-visible:text-white" />
                  </Link>
                  <Link
                    to="/refund-policy"
                    className="group flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-[#EEEAFE] p-3.5 font-bold text-[#17142B] transition-colors duration-200 hover:bg-[#5738F5] hover:text-white focus-visible:bg-[#5738F5] focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                  >
                    <span>Refund Policy</span>
                    <HelpCircle className="h-3.5 w-3.5 flex-none text-[#4328D9] transition-colors duration-200 group-hover:text-white group-focus-visible:text-white" />
                  </Link>
                  <Link
                    to="/cookie-policy"
                    className="group flex min-h-12 items-center justify-between gap-2 rounded-2xl bg-[#EEEAFE] p-3.5 font-bold text-[#17142B] transition-colors duration-200 hover:bg-[#5738F5] hover:text-white focus-visible:bg-[#5738F5] focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                  >
                    <span>Cookie Policy</span>
                    <MessageSquare className="h-3.5 w-3.5 flex-none text-[#4328D9] transition-colors duration-200 group-hover:text-white group-focus-visible:text-white" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Self-serve shortcuts before writing in */}
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Plan and billing questions",
                desc: "Free ₹0, Pro ₹149/mo, Business ₹299/mo, and what each plan includes.",
                href: "/pricing",
                cta: "See pricing",
              },
              {
                title: "How a feature works",
                desc: "Link in bio, UPI support, media kit, email capture, and QR codes.",
                href: "/features",
                cta: "See features",
              },
              {
                title: "Answers without writing in",
                desc: "Accounts, plans, UPI tips, hosted pages, printed QR codes, and cancellation — in the Help Centre.",
                href: "/help",
                cta: "Open Help Centre",
              },
              {
                title: "Just need a QR code",
                desc: "Free generators for links, WiFi, WhatsApp, UPI, and more — no account for the basics.",
                href: "/tools",
                cta: "Browse free tools",
              },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.href}
                className="group flex flex-col rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm transition duration-200 hover:border-[#5738F5]/50 focus-visible:border-[#5738F5]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 motion-safe:hover:-translate-y-1 motion-safe:focus-visible:-translate-y-1"
              >
                <span className="text-base font-extrabold tracking-tight text-[#17142B] transition-colors duration-200 group-hover:text-[#4328D9] group-focus-visible:text-[#4328D9]">
                  {item.title}
                </span>
                <span className="mt-1.5 text-sm leading-relaxed text-[#4B4566]">{item.desc}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-[#4328D9]">
                  {item.cta}
                  <Send
                    className="h-3.5 w-3.5 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>

          {/* What to include, by category, plus a safety note */}
          <div className="mt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#17142B] sm:text-3xl">
              What to include so we can help first time
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#4B4566] md:text-base">
              Pick the category that fits and add the details below. It saves a round of
              back-and-forth. Signed-in users can also open a ticket in Dashboard &gt; Settings &gt;
              Support, where your account is already attached.
            </p>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  title: "General support & QR help",
                  desc: "Your QRslice username, the page or tool link, what you expected, what happened instead, and the exact error text if you saw one. For a printed code, include the code shown on the standee — never the claim PIN.",
                },
                {
                  title: "Billing & subscriptions",
                  desc: "The email on the account, your current plan, and the invoice or order reference from Dashboard > Settings > Billing. That screen also lists receipts you can download as CSV.",
                },
                {
                  title: "Refund request",
                  desc: "The invoice or order reference and the plan you bought. Cancelling first stops renewal; refund eligibility is set out in the Refund & Cancellation Policy linked above.",
                },
                {
                  title: "Privacy / data / DMCA",
                  desc: "What data the request is about and the email tied to the account, so we can verify it is yours. Account deletion is also self-serve in Dashboard > Settings > Account.",
                },
                {
                  title: "Copyright or trademark report",
                  desc: "The exact page link, what content is yours, and where the original lives. Reports from the page itself also work — use the report option on the creator page.",
                },
                {
                  title: "Custom domain help",
                  desc: "Your domain, your QRslice username, and a screenshot or the exact text of any DNS error. Custom domains are a Business plan feature.",
                },
              ].map((item) => (
                <article
                  key={item.title}
                  className="rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm"
                >
                  <h3 className="text-base font-extrabold tracking-tight text-[#17142B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B4566]">{item.desc}</p>
                </article>
              ))}
            </div>
            <div className="mt-6 rounded-3xl border border-[#E4DEFF] bg-white p-6 shadow-sm sm:p-7">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-[#17142B]">
                <ShieldCheck className="h-5 w-5 text-[#4328D9]" aria-hidden="true" />
                Keep your secrets secret
              </h3>
              <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[#4B4566]">
                QRslice will never ask for your password, a one-time code, or the claim PIN printed
                on the back of a QR standee — in this form or anywhere else. If a message claiming
                to be from QRslice asks for any of those, do not reply with them; send us the
                details through this form instead. UPI tips also never pass through QRslice, so
                nobody from QRslice can ask you to &quot;release&quot; a tip payment.
              </p>
            </div>
          </div>
        </div>
      </main>

      <MarketingFooter hideCta />
    </div>
  );
}
