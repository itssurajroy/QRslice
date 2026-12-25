/**
 * Env-gated Resend transactional email senders (welcome, billing, support).
 * Auth emails (verify / reset password) are managed by Supabase Auth in the dashboard.
 * Fails gracefully when RESEND_API_KEY is not configured and never logs API keys.
 */
export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

const DEFAULT_FROM = "QRslice <support@qrslice.com>";
const SITE_URL = "https://www.qrslice.com";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapLayout(title: string, bodyHtml: string, ctaLabel: string, ctaUrl: string): string {
  return `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:24px;background:#f5f3ff;font-family:system-ui,-apple-system,sans-serif;color:#17142b;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #ddd3ff;">
<tr><td style="background:#5738f5;padding:20px 24px;">
<img src="${SITE_URL}/icon.png" alt="QRslice" width="32" height="32" style="vertical-align:middle;border-radius:8px;" />
<span style="color:#ffffff;font-weight:800;font-size:18px;margin-left:10px;vertical-align:middle;">QRslice</span>
</td></tr>
<tr><td style="padding:28px 24px;">
<h1 style="margin:0 0 12px;font-size:22px;font-weight:800;color:#17142b;">${escapeHtml(title)}</h1>
<div style="font-size:14px;line-height:1.6;color:#4b4763;">${bodyHtml}</div>
<div style="margin-top:24px;">
<a href="${escapeHtml(ctaUrl)}" style="display:inline-block;min-height:44px;line-height:44px;padding:0 22px;background:#5738f5;color:#ffffff;text-decoration:none;border-radius:12px;font-weight:700;font-size:14px;">${escapeHtml(ctaLabel)}</a>
</div>
</td></tr>
<tr><td style="padding:16px 24px;background:#faf9ff;border-top:1px solid #eeeafe;font-size:12px;color:#6b7280;">
<a href="${SITE_URL}" style="color:#5738f5;text-decoration:none;">qrslice.com</a> ·
<a href="${SITE_URL}/privacy" style="color:#5738f5;text-decoration:none;">Privacy</a> ·
<a href="${SITE_URL}/terms" style="color:#5738f5;text-decoration:none;">Terms</a> ·
<a href="${SITE_URL}/dmca" style="color:#5738f5;text-decoration:none;">DMCA</a>
</td></tr>
</table></body></html>`;
}

async function sendResendEmail(
  to: string,
  subject: string,
  html: string,
  text: string,
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, skipped: true };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: DEFAULT_FROM, to: [to], subject, html, text }),
    });
    if (!res.ok) {
      return { sent: false, error: `Resend HTTP ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "Network error" };
  }
}

export async function sendWelcomeEmail(to: string, username: string): Promise<EmailSendResult> {
  const safeUser = escapeHtml(username);
  return sendResendEmail(
    to,
    "Welcome to QRslice",
    wrapLayout(
      "Welcome to QRslice",
      `<p>Your page <strong>@${safeUser}</strong> is ready to customize. Add your links, UPI tip button, and QR codes with 0% platform fee.</p>`,
      "Open Dashboard",
      `${SITE_URL}/dashboard`,
    ),
    `Welcome to QRslice! Your page @${username} is ready. Open your dashboard: ${SITE_URL}/dashboard`,
  );
}

export async function sendBillingReceiptEmail(
  to: string,
  planName: string,
  amountInr: number,
): Promise<EmailSendResult> {
  const safePlan = escapeHtml(planName);
  return sendResendEmail(
    to,
    `QRslice ${planName} Plan Receipt`,
    wrapLayout(
      "Payment received",
      `<p>Thank you for upgrading to <strong>${safePlan}</strong>. Amount paid: <strong>INR ${amountInr}</strong>.</p>`,
      "Manage Plan",
      `${SITE_URL}/dashboard/settings`,
    ),
    `Payment received for QRslice ${planName} plan. Amount: INR ${amountInr}. Manage plan: ${SITE_URL}/dashboard/settings`,
  );
}

export async function sendSupportAckEmail(
  to: string,
  subjectSummary: string,
): Promise<EmailSendResult> {
  const safeSummary = escapeHtml(subjectSummary);
  return sendResendEmail(
    to,
    "We received your message — QRslice Support",
    wrapLayout(
      "Support request received",
      `<p>Thanks for contacting QRslice about: <strong>${safeSummary}</strong>. Our team will reply to this email address shortly.</p>`,
      "Visit Help Center",
      `${SITE_URL}/help`,
    ),
    `Thanks for contacting QRslice about "${subjectSummary}". Help center: ${SITE_URL}/help`,
  );
}
