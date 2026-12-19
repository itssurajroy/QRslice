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

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Contact Us & Grievance Redressal | QRslice" },
      {
        name: "description",
        content:
          "Contact the QRslice support, legal, and compliance team. Details of our statutory Grievance Officer under India IT Rules 2021 and DPDP Act 2023.",
      },
      { property: "og:title", content: "Contact Us & Grievance Redressal | QRslice" },
      {
        property: "og:description",
        content:
          "Contact the QRslice support, legal, and compliance team. Details of our statutory Grievance Officer under India IT Rules 2021 and DPDP Act 2023.",
      },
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
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      {/* Hero Header */}
      <div className="border-b border-border bg-gradient-to-b from-primary/5 via-background to-background pt-12 pb-14">
        <div className="container-app text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary mb-3">
            <MessageSquare className="h-3.5 w-3.5" />
            Creator Support & Statutory Directory
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink">
            We're here to help.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
            Have a question about your dynamic QR codes, need help with subscriptions, or wish to
            contact our statutory legal and grievance officers? Reach out to our dedicated team.
          </p>
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="container-app py-12 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl font-bold text-ink mb-1">Send us a message</h2>
              <p className="text-xs text-muted-foreground mb-6">
                Fill out the form below and we will route your enquiry to the relevant specialist.
              </p>

              {submitted ? (
                <div
                  role="status"
                  className="rounded-xl border border-success/30 bg-success/5 p-6 text-center space-y-3"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-ink">Message Received!</h3>
                  {ticketId && (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-mono font-bold text-ink">
                      Ticket Reference: {ticketId}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Thank you, <strong>{name}</strong>. A support ticket has been opened for{" "}
                    <strong>{email}</strong>. Our team typically responds within 24 business hours.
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
                      <label htmlFor="name" className="text-xs font-semibold text-ink">
                        Your Name <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="name"
                        required
                        placeholder="Alex Rivera"
                        value={name}
                        aria-invalid={Boolean(errors.name)}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                        }}
                      />
                      {errors.name && (
                        <p role="alert" className="text-xs text-destructive">
                          {errors.name}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="email" className="text-xs font-semibold text-ink">
                        Email Address <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="email"
                        type="email"
                        required
                        placeholder="alex@example.com"
                        value={email}
                        aria-invalid={Boolean(errors.email)}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                        }}
                      />
                      {errors.email && (
                        <p role="alert" className="text-xs text-destructive">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="category" className="text-xs font-semibold text-ink">
                      Inquiry Category
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="support">General Creator Support & QR Help</option>
                      <option value="billing">Billing, Subscriptions & Invoicing</option>
                      <option value="refund">Refund Request</option>
                      <option value="grievance">
                        Statutory Grievance / Privacy Request (DPDP Act)
                      </option>
                      <option value="copyright">Copyright / Trademark / DMCA Notice</option>
                      <option value="enterprise">Custom Domain & Enterprise Partnership</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="subject" className="text-xs font-semibold text-ink">
                      Subject <span className="text-destructive">*</span>
                    </label>
                    <Input
                      id="subject"
                      required
                      placeholder="Brief summary of your inquiry..."
                      value={subject}
                      aria-invalid={Boolean(errors.subject)}
                      onChange={(e) => {
                        setSubject(e.target.value);
                        if (errors.subject) setErrors((prev) => ({ ...prev, subject: "" }));
                      }}
                    />
                    {errors.subject && (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.subject}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="message" className="text-xs font-semibold text-ink">
                      Message <span className="text-destructive">*</span>
                    </label>
                    <Textarea
                      id="message"
                      required
                      rows={5}
                      placeholder="Please provide details, error messages, or username..."
                      value={message}
                      aria-invalid={Boolean(errors.message)}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) setErrors((prev) => ({ ...prev, message: "" }));
                      }}
                    />
                    {errors.message && (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    By submitting this form, you acknowledge that our support team processes your
                    contact details in accordance with our{" "}
                    <Link to="/privacy" className="text-primary underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>

                  <Button type="submit" className="w-full sm:w-auto px-6" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                        Send Message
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
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                How to reach us
              </h3>

              <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                <p>
                  Use the contact form on this page for account help, billing questions, privacy
                  requests, or reporting abuse.
                </p>
                <div className="flex items-start gap-3 pt-1">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-ink">Include your QRslice username</p>
                    <p className="text-muted-foreground mt-0.5">
                      Adding your page handle or order ID helps us respond faster.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Grievance & Privacy Card */}
            <div className="rounded-2xl border border-primary/20 bg-pale/50 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">Grievance &amp; Privacy Inquiries</h3>
                  <p className="text-xs text-muted-foreground">
                    QRslice support &amp; data requests
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
                <p>
                  Select <strong className="text-ink">Privacy / Data Request</strong> or{" "}
                  <strong className="text-ink">Abuse / Report Page</strong> in the form category
                  dropdown to route your request directly.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
                <p className="font-semibold text-ink flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  Response target
                </p>
                <p className="text-muted-foreground">
                  We aim to acknowledge inquiries within <strong>1–2 business days</strong>.
                </p>
              </div>
            </div>

            {/* Quick links to policies */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Helpful Legal Resources
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <Link
                  to="/terms"
                  className="rounded-lg border border-border p-2.5 text-foreground hover:bg-muted hover:text-primary transition flex items-center justify-between"
                >
                  <span>Terms of Service</span>
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
                <Link
                  to="/privacy"
                  className="rounded-lg border border-border p-2.5 text-foreground hover:bg-muted hover:text-primary transition flex items-center justify-between"
                >
                  <span>Privacy Policy</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
                <Link
                  to="/refund-policy"
                  className="rounded-lg border border-border p-2.5 text-foreground hover:bg-muted hover:text-primary transition flex items-center justify-between"
                >
                  <span>Refund Policy</span>
                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
                <Link
                  to="/cookie-policy"
                  className="rounded-lg border border-border p-2.5 text-foreground hover:bg-muted hover:text-primary transition flex items-center justify-between"
                >
                  <span>Cookie Policy</span>
                  <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
