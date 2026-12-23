/**
 * Shared responsive HTML + plain-text email layout for QRslice.
 * Uses table-based 600px layout and inline CSS only (no external CSS/JS).
 */

export function escapeEmailHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface EmailShellOptions {
  preheader: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  noteHtml?: string;
}

export function renderEmailShell({
  preheader,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  noteHtml,
}: EmailShellOptions): string {
  const safePreheader = escapeEmailHtml(preheader);
  const safeHeading = escapeEmailHtml(heading);
  const ctaBlock =
    ctaLabel && ctaUrl
      ? `<tr>
          <td align="center" style="padding:24px 0 12px 0;">
            <a href="${escapeEmailHtml(ctaUrl)}"
               style="display:inline-block;min-height:44px;line-height:44px;padding:0 28px;background:#5738F5;color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;font-weight:800;text-decoration:none;border-radius:12px;border:2px solid #17142B;">
              ${escapeEmailHtml(ctaLabel)}
            </a>
          </td>
        </tr>`
      : "";

  const noteBlock = noteHtml
    ? `<tr>
        <td style="padding:16px 0 0 0;border-top:1px solid #EEEAFE;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:12px;line-height:1.6;color:#4B4763;">
          ${noteHtml}
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F1FF;color:#17142B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${safePreheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F1FF;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border:2px solid #17142B;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#5738F5;padding:20px 28px;border-bottom:2px solid #17142B;">
              <a href="https://www.qrslice.com" style="text-decoration:none;font-size:22px;font-weight:900;letter-spacing:-0.03em;color:#FFFFFF;">
                <img src="https://www.qrslice.com/icon.png" alt="QRslice" width="32" height="32" style="display:inline-block;vertical-align:middle;border-radius:8px;margin-right:10px;border:0;object-fit:contain;" />
                <span style="vertical-align:middle;">QRslice</span>
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-size:24px;font-weight:900;line-height:1.2;letter-spacing:-0.02em;color:#17142B;padding-bottom:12px;">
                    ${safeHeading}
                  </td>
                </tr>
                <tr>
                  <td style="font-size:15px;line-height:1.65;color:#4B4763;">
                    ${bodyHtml}
                  </td>
                </tr>
                ${ctaBlock}
                ${noteBlock}
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FBFAFF;border-top:1px solid #EEEAFE;padding:18px 28px;font-size:12px;line-height:1.6;color:#4B4763;text-align:center;">
              <a href="https://www.qrslice.com" style="color:#4328D9;font-weight:700;text-decoration:none;">qrslice.com</a>
              &nbsp;&middot;&nbsp;
              <a href="mailto:support@qrslice.com" style="color:#4328D9;font-weight:700;text-decoration:none;">support@qrslice.com</a>
              &nbsp;&middot;&nbsp;
              <a href="https://www.qrslice.com/privacy" style="color:#4B4763;text-decoration:underline;">Privacy</a>
              &nbsp;&middot;&nbsp;
              <a href="https://www.qrslice.com/terms" style="color:#4B4763;text-decoration:underline;">Terms</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function renderStoreReceiptEmail(params: {
  productTitle: string;
  sellerName: string;
  orderId: string;
  amountInr: number;
  downloadLink: string;
}): RenderedEmail {
  const safeTitle = escapeEmailHtml(params.productTitle);
  const safeSeller = escapeEmailHtml(params.sellerName);
  const safeOrderId = escapeEmailHtml(params.orderId);
  const subject = `Your purchase: ${params.productTitle} — QRslice`;

  const html = renderEmailShell({
    preheader: `Download link ready for ${params.productTitle} (Order ${params.orderId}).`,
    heading: `Your purchase: ${params.productTitle}`,
    bodyHtml: `
      <p style="margin:0 0 16px 0;">Thank you for your order with <strong>${safeSeller}</strong> on QRslice.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FBFAFF;border:2px solid #DDD3FF;border-radius:12px;">
        <tr><td style="padding:14px 16px;font-size:13px;line-height:1.8;color:#17142B;">
          <strong>Product:</strong> ${safeTitle}<br />
          <strong>Price Paid:</strong> &#8377;${params.amountInr} (Includes 18% GST)<br />
          <strong>Seller:</strong> ${safeSeller}<br />
          <strong>Order ID:</strong> ${safeOrderId}
        </td></tr>
      </table>`,
    ctaLabel: "Download Your Files",
    ctaUrl: params.downloadLink,
    noteHtml:
      "Download links are valid for 30 days (up to 5 downloads). If expired, you can enter your email to refresh access anytime.",
  });

  const text = [
    `Your purchase: ${params.productTitle}`,
    "",
    `Thank you for your order with ${params.sellerName} on QRslice.`,
    `Product: ${params.productTitle}`,
    `Price Paid: INR ${params.amountInr} (Includes 18% GST)`,
    `Seller: ${params.sellerName}`,
    `Order ID: ${params.orderId}`,
    "",
    `Download: ${params.downloadLink}`,
    "",
    "Download links are valid for 30 days (up to 5 downloads).",
    "Support: support@qrslice.com",
  ].join("\n");

  return { subject, html, text };
}

export function renderWelcomeEmail(
  name: string,
  dashboardUrl = "https://www.qrslice.com/dashboard",
): RenderedEmail {
  const safeName = escapeEmailHtml(name || "Creator");
  return {
    subject: "Welcome to QRslice",
    html: renderEmailShell({
      preheader: "Your link-in-bio page and free QR tools are ready.",
      heading: `Welcome to QRslice, ${name || "Creator"}`,
      bodyHtml: `<p style="margin:0;">Hi ${safeName}, your account is ready. Claim your link, customize your page, and download your first QR code. Free stays &#8377;0 forever (Pro &#8377;149/mo · Business &#8377;299/mo).</p>`,
      ctaLabel: "Open Dashboard",
      ctaUrl: dashboardUrl,
    }),
    text: `Welcome to QRslice, ${name || "Creator"}.\n\nOpen your dashboard: ${dashboardUrl}\nSupport: support@qrslice.com`,
  };
}

export function renderVerifyEmail(verifyUrl: string): RenderedEmail {
  return {
    subject: "Confirm your QRslice email",
    html: renderEmailShell({
      preheader: "Confirm your email address to activate your QRslice account.",
      heading: "Confirm your email address",
      bodyHtml: `<p style="margin:0;">Click the button below to confirm your email and start using QRslice.</p>`,
      ctaLabel: "Confirm Email",
      ctaUrl: verifyUrl,
      noteHtml: "If you did not create a QRslice account, you can safely ignore this email.",
    }),
    text: `Confirm your QRslice email:\n${verifyUrl}\n\nIf you did not sign up, ignore this email.`,
  };
}

export function renderPasswordResetEmail(resetUrl: string): RenderedEmail {
  return {
    subject: "Reset your QRslice password",
    html: renderEmailShell({
      preheader: "Use this link to choose a new password for your QRslice account.",
      heading: "Reset your password",
      bodyHtml: `<p style="margin:0;">We received a request to reset your QRslice password. Click below to set a new one.</p>`,
      ctaLabel: "Reset Password",
      ctaUrl: resetUrl,
      noteHtml: "If you did not request a password reset, you can safely ignore this email.",
    }),
    text: `Reset your QRslice password:\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
  };
}

export function renderBillingReceiptEmail(params: {
  planName: string;
  amountInr: number;
  billingCycle: string;
  settingsUrl?: string;
}): RenderedEmail {
  const settingsUrl = params.settingsUrl ?? "https://www.qrslice.com/dashboard/settings";
  return {
    subject: `QRslice receipt: ${params.planName} plan`,
    html: renderEmailShell({
      preheader: `Payment received for ${params.planName} (₹${params.amountInr}).`,
      heading: `Payment received`,
      bodyHtml: `<p style="margin:0;">Thank you for subscribing to QRslice <strong>${escapeEmailHtml(params.planName)}</strong> (&#8377;${params.amountInr} / ${escapeEmailHtml(params.billingCycle)}).</p>`,
      ctaLabel: "Manage Billing",
      ctaUrl: settingsUrl,
    }),
    text: `Payment received for QRslice ${params.planName} (INR ${params.amountInr} / ${params.billingCycle}).\nManage billing: ${settingsUrl}`,
  };
}

export function renderSupportReplyEmail(params: {
  ticketSubject: string;
  replyText: string;
  ticketUrl?: string;
}): RenderedEmail {
  const ticketUrl = params.ticketUrl ?? "https://www.qrslice.com/dashboard/settings";
  return {
    subject: `Re: ${params.ticketSubject} — QRslice Support`,
    html: renderEmailShell({
      preheader: `New reply on your support request: ${params.ticketSubject}`,
      heading: "Reply from QRslice Support",
      bodyHtml: `<p style="margin:0 0 12px 0;"><strong>Subject:</strong> ${escapeEmailHtml(params.ticketSubject)}</p><p style="margin:0;">${escapeEmailHtml(params.replyText)}</p>`,
      ctaLabel: "View in Dashboard",
      ctaUrl: ticketUrl,
    }),
    text: `Reply from QRslice Support\nSubject: ${params.ticketSubject}\n\n${params.replyText}\n\nView: ${ticketUrl}`,
  };
}
