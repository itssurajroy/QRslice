import { describe, expect, it } from "vitest";
import crypto from "node:crypto";
import { generateDownloadToken, verifyDownloadToken } from "@/lib/monetization.functions";
import { verifyWebhookSignature, enforceProfileQuota } from "@/lib/billing.functions";
import { isSafeUrl, safeUrl, validateUsername, RESERVED_USERNAMES } from "@/lib/validation";
import { sanitizeHtml } from "@/lib/media";
import { validateCreateDynamicQrInput, validateUpdateDynamicQrInput } from "@/lib/qr.functions";

describe("Phase 7: Security, Testing, Performance & Production Hardening Suite", () => {
  // =========================================================================
  // 1. Timing-Attack Safe Comparison & Signature Verification
  // =========================================================================
  describe("1. Timing-Attack Safe Comparison & Signature Verification", () => {
    const testSecret = "test_webhook_and_token_secret_32_chars_long";
    const rawPayload = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_test12345",
            amount: 14900,
            currency: "INR",
          },
        },
      },
    });

    it("verifies genuine HMAC-SHA256 webhook signatures in constant time", () => {
      const validSig = crypto.createHmac("sha256", testSecret).update(rawPayload).digest("hex");

      expect(verifyWebhookSignature(rawPayload, validSig, testSecret)).toBe(true);
    });

    it("verifies signatures with uppercase hex characters and surrounding whitespace", () => {
      const validSig = crypto.createHmac("sha256", testSecret).update(rawPayload).digest("hex");

      const upperSig = `  ${validSig.toUpperCase()}  `;
      expect(verifyWebhookSignature(rawPayload, upperSig, testSecret)).toBe(true);
    });

    it("rejects tampered payloads against authentic signature", () => {
      const validSig = crypto.createHmac("sha256", testSecret).update(rawPayload).digest("hex");

      const tamperedPayload = JSON.stringify({
        ...JSON.parse(rawPayload),
        event: "payment.refunded",
      });

      expect(verifyWebhookSignature(tamperedPayload, validSig, testSecret)).toBe(false);
    });

    it("rejects mismatched signatures without throwing RangeError (constant-time digest comparison)", () => {
      // Shorter signature
      expect(verifyWebhookSignature(rawPayload, "abcdef1234", testSecret)).toBe(false);
      // Empty signature
      expect(verifyWebhookSignature(rawPayload, "", testSecret)).toBe(false);
      // Much longer signature (128 chars)
      expect(verifyWebhookSignature(rawPayload, "a".repeat(128), testSecret)).toBe(false);
      // Equal length but tampered character
      const validSig = crypto.createHmac("sha256", testSecret).update(rawPayload).digest("hex");
      const tamperedChar = validSig[0] === "a" ? "b" : "a";
      const tamperedSig = tamperedChar + validSig.slice(1);
      expect(verifyWebhookSignature(rawPayload, tamperedSig, testSecret)).toBe(false);
    });

    it("cryptographically verifies download tokens and protects against timing attacks", () => {
      const token = generateDownloadToken(
        "order_1001",
        "prod_5001",
        "buyer@example.com",
        15 * 60 * 1000,
        testSecret,
      );

      const res = verifyDownloadToken(token, testSecret);
      expect(res.valid).toBe(true);
      if (res.valid) {
        expect(res.payload.orderId).toBe("order_1001");
        expect(res.payload.productId).toBe("prod_5001");
        expect(res.payload.buyerEmail).toBe("buyer@example.com");
      }

      // Tampered signature with varying lengths must fail cleanly without throwing RangeError
      const [payloadPart] = token.split(".");
      expect(verifyDownloadToken(`${payloadPart}.invalid`, testSecret).valid).toBe(false);
      expect(verifyDownloadToken(`${payloadPart}.${"x".repeat(100)}`, testSecret).valid).toBe(
        false,
      );
      expect(verifyDownloadToken(`${payloadPart}.`, testSecret).valid).toBe(false);
    });
  });

  // =========================================================================
  // 2. Comprehensive Input Sanitization & XSS Payload Neutralization
  // =========================================================================
  describe("2. Comprehensive Input Sanitization (sanitizeHtml)", () => {
    it("strips script tags and inner contents", () => {
      const raw = '<div>Hello <script>alert("XSS")</script>World</div>';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("<script");
      expect(clean).not.toContain("alert");
      expect(clean).toContain("Hello World");
    });

    it("neutralizes nested script tag bypasses (<scr<script>ipt>)", () => {
      const nested = "<p>Test <scr<script>ipt>alert(1)</script>content</p>";
      const clean = sanitizeHtml(nested);
      expect(clean).not.toContain("<script");
      expect(clean).not.toContain("alert");
    });

    it("strips inline event listeners with various delimiters and casings", () => {
      const payloads = [
        '<img src="https://example.com/pic.jpg" onerror="alert(1)" />',
        "<img src=\"https://example.com/pic.jpg\" OnError='alert(1)' />",
        "<svg/onload=alert(2)>",
        '<body/onload="alert(3)">',
        "<details ontoggle=alert(4)>Details</details>",
        "<button onfocus=alert(5) onclick=\"fetch('https://evil.com')\">Click</button>",
        '<div onanimationstart="alert(6)">Anim</div>',
      ];

      for (const p of payloads) {
        const clean = sanitizeHtml(p);
        expect(clean).not.toMatch(/on[a-z]+\s*=/i);
        expect(clean).not.toContain("alert(");
        expect(clean).not.toContain("evil.com");
      }
    });

    it("strips style hijacking and unclosed dangerous tags", () => {
      const raw =
        '<style>body { display: none !important; }</style><script src="https://evil.com/x.js">';
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("<style");
      expect(clean).not.toContain("<script");
    });

    it("strips forbidden iframe, object, embed, and form elements", () => {
      const raw = `
        <iframe src="https://malicious.com"></iframe>
        <object data="https://malicious.com/exploit.swf"></object>
        <embed src="https://malicious.com/flash.swf"></embed>
        <form action="https://phishing.com/steal"><input name="pass" /></form>
        <p>Legitimate creator bio</p>
      `;
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("<iframe");
      expect(clean).not.toContain("<object");
      expect(clean).not.toContain("<embed");
      expect(clean).not.toContain("<form");
      expect(clean).toContain("<p>Legitimate creator bio</p>");
    });

    it("neutralizes javascript:, vbscript:, and data: URIs in attributes without fragment corruption", () => {
      const raw = `
        <a href="javascript:alert('pwned')">Click Link</a>
        <a href='javascript:alert("pwned")'>Single Quoted</a>
        <a href="vbscript:msgbox('hello')">VBScript Link</a>
        <a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">Data URI</a>
        <img src="data:image/svg+xml;utf8,<svg onload=alert(1)></svg>" alt="svg-xss" />
        <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" alt="data-img" />
        <img src="https://example.com/avatar.png" alt="avatar" />
      `;
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("javascript:");
      expect(clean).not.toContain("vbscript:");
      expect(clean).not.toContain("data:text/html");
      expect(clean).not.toContain("data:image/svg+xml");
      expect(clean).not.toContain("data:image/png");
      expect(clean).not.toContain("'pwned')");
      expect(clean).not.toContain('"pwned")');
      expect(clean).toContain("<a>Click Link</a>");
      expect(clean).toContain("<a>Single Quoted</a>");
      expect(clean).toContain("<a>VBScript Link</a>");
      expect(clean).toContain("<a>Data URI</a>");
      expect(clean).toContain('<img src="https://example.com/avatar.png" alt="avatar">');
    });

    it("strips style attributes and control-char obfuscated event handlers while adding rel=noopener noreferrer", () => {
      const raw = `
        <p style="position:fixed;inset:0;background:url(javascript:alert(1))">Styled</p>
        <div \x00onmouseover="alert(1)" on\x07click="alert(2)">Hover</div>
        <a href="https://example.com/docs" target="_blank">Docs</a>
      `;
      const clean = sanitizeHtml(raw);
      expect(clean).not.toContain("style=");
      expect(clean).not.toContain("onmouseover");
      expect(clean).not.toContain("onclick");
      expect(clean).not.toContain("alert(");
      expect(clean).toContain("<p>Styled</p>");
      expect(clean).toContain("<div>Hover</div>");
      expect(clean).toContain('href="https://example.com/docs"');
      expect(clean).toContain('rel="noopener noreferrer"');
    });

    it("neutralizes HTML entity-encoded and obfuscated javascript: URI schemes", () => {
      const payloads = [
        '<a href="javascript&colon;alert(1)">Colon Entity</a>',
        '<a href="jav&#x61;script:alert(2)">Hex Entity</a>',
        '<a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;alert(3)">All Decimal Entities</a>',
        '<a href="java&#x09;script:alert(4)">Tab Obfuscation</a>',
        '<a href="java&#00;script:alert(5)">Null Byte Obfuscation</a>',
        '<a href="&NewLine;javascript:alert(6)">Newline Entity</a>',
        '<img srcset="javascript:alert(7)" />',
      ];

      for (const p of payloads) {
        const clean = sanitizeHtml(p);
        expect(clean).not.toContain("alert(");
        expect(clean).not.toMatch(/javascript/i);
      }
    });

    it("preserves safe HTML tags, attributes, and formatting", () => {
      const safe = `
        <h2>Welcome to my Channel</h2>
        <p>Check out my <b>latest video</b> and <i>projects</i>!</p>
        <a href="https://youtube.com/mychannel" target="_blank" rel="noopener">Watch on YouTube</a>
      `;
      const clean = sanitizeHtml(safe);
      expect(clean).toContain("<h2>Welcome to my Channel</h2>");
      expect(clean).toContain("<b>latest video</b>");
      expect(clean).toContain("<i>projects</i>");
      expect(clean).toContain('href="https://youtube.com/mychannel"');
    });
  });

  // =========================================================================
  // 3. Protocol Injection Rejection across isSafeUrl & Dynamic QRs
  // =========================================================================
  describe("3. Protocol Injection Rejection across isSafeUrl & Dynamic QRs", () => {
    it("strictly blocks javascript:, data:, vbscript:, and file: schemes in isSafeUrl", () => {
      const dangerousUrls = [
        "javascript:alert(1)",
        "javascript:alert(document.cookie)",
        "JAVASCRIPT:void(0)",
        "javascript:/*--></title></style></textarea>*/<script>alert(1)</script>",
        "data:text/html,<script>alert(1)</script>",
        "data:application/javascript;base64,YWxlcnQoMSk=",
        "vbscript:msgbox(1)",
        "file:///etc/passwd",
        "file://localhost/c$/boot.ini",
        "blob:https://example.com/uuid",
        "//evil.com/phish",
      ];

      for (const u of dangerousUrls) {
        expect(isSafeUrl(u)).toBe(false);
        expect(safeUrl(u)).toBeNull();
      }
    });

    it("blocks obfuscated scheme attacks with control characters or whitespace", () => {
      const obfuscated = [
        "java\0script:alert(1)",
        "java\x01script:alert(1)",
        " java script:alert(1)",
        "   javascript:alert(1)",
      ];

      for (const u of obfuscated) {
        expect(isSafeUrl(u)).toBe(false);
      }
    });

    it("permits verified safe schemes: https://, localhost http, and upi://pay", () => {
      expect(isSafeUrl("https://qrslice.com")).toBe(true);
      expect(isSafeUrl("https://instagram.com/my_profile")).toBe(true);
      expect(isSafeUrl("https://wa.me/919876543210")).toBe(true);
      expect(isSafeUrl("upi://pay?pa=creator@upi&pn=Creator&am=150&cu=INR")).toBe(true);
      expect(isSafeUrl("http://localhost:3000")).toBe(true);
      expect(isSafeUrl("http://127.0.0.1:8080/preview")).toBe(true);
    });

    it("blocks non-localhost HTTP URLs and private/RFC1918/metadata SSRF IPs", () => {
      expect(isSafeUrl("http://unencrypted-site.com")).toBe(false);
      expect(isSafeUrl("http://phishing.com")).toBe(false);

      const ssrfUrls = [
        "https://169.254.169.254/latest/meta-data/",
        "https://metadata.google.internal/computeMetadata/v1/",
        "https://10.0.0.1/admin",
        "https://172.16.0.1/internal",
        "https://172.31.255.254/internal",
        "https://192.168.1.1/router",
        "https://0.0.0.0/",
        "https://[::1]/",
        "https://127.0.0.1/",
        "https://printer.local/",
      ];
      for (const u of ssrfUrls) {
        expect(isSafeUrl(u)).toBe(false);
        expect(safeUrl(u)).toBeNull();
      }
      // Public non-RFC1918 IPs remain permitted
      expect(isSafeUrl("https://172.32.0.1/public")).toBe(true);
    });

    it("enforces safe URL validation when creating dynamic QRs", () => {
      // Valid HTTPS destination URL passes
      const valid = validateCreateDynamicQrInput({
        profileId: "00000000-0000-0000-0000-000000000001",
        code: "summer-sale",
        destinationUrl: "https://myshop.com/promo",
        title: "Summer Promotion",
      });
      expect(valid.destinationUrl).toBe("https://myshop.com/promo");

      // Dangerous schemes throw
      expect(() =>
        validateCreateDynamicQrInput({
          profileId: "00000000-0000-0000-0000-000000000001",
          code: "xss-test",
          destinationUrl: "javascript:alert(document.cookie)",
        }),
      ).toThrow(/valid public destination url/i);

      expect(() =>
        validateCreateDynamicQrInput({
          profileId: "00000000-0000-0000-0000-000000000001",
          code: "data-test",
          destinationUrl: "data:text/html,<script>alert(1)</script>",
        }),
      ).toThrow(/valid public destination url/i);

      expect(() =>
        validateCreateDynamicQrInput({
          profileId: "00000000-0000-0000-0000-000000000001",
          code: "ftp-test",
          destinationUrl: "ftp://evil.com/resource",
        }),
      ).toThrow(/valid public destination url/i);
    });

    it("enforces safe URL validation when updating dynamic QRs", () => {
      const valid = validateUpdateDynamicQrInput({
        id: "qr-1",
        profileId: "p-1",
        destinationUrl: "https://myshop.com/updated",
      });
      expect(valid.destinationUrl).toBe("https://myshop.com/updated");

      expect(() =>
        validateUpdateDynamicQrInput({
          id: "qr-1",
          profileId: "p-1",
          destinationUrl: "javascript:alert(1)",
        }),
      ).toThrow(/valid public destination url/i);

      expect(() =>
        validateUpdateDynamicQrInput({
          id: "qr-1",
          profileId: "p-1",
          destinationUrl: "http://insecure-http.com",
        }),
      ).toThrow(/valid public destination url/i);
    });
  });

  // =========================================================================
  // 4. Server-Side Access Control, Quota Enforcement & RLS Trigger Validation
  // =========================================================================
  describe("4. Access Control, Quotas & RLS Invariants", () => {
    it("enforces multi-profile plan limits via enforceProfileQuota", () => {
      // Free/Pro tier allows maximum 1 profile
      expect(enforceProfileQuota("free", 0).allowed).toBe(true);
      expect(enforceProfileQuota("free", 1).allowed).toBe(false);
      expect(enforceProfileQuota("free", 1).maxAllowed).toBe(1);

      expect(enforceProfileQuota("pro", 0).allowed).toBe(true);
      expect(enforceProfileQuota("pro", 1).allowed).toBe(false);
      expect(enforceProfileQuota("pro", 1).maxAllowed).toBe(1);

      // Business tier allows up to 3 profiles
      expect(enforceProfileQuota("business", 0).allowed).toBe(true);
      expect(enforceProfileQuota("business", 1).allowed).toBe(true);
      expect(enforceProfileQuota("business", 2).allowed).toBe(true);
      expect(enforceProfileQuota("business", 3).allowed).toBe(false);
      expect(enforceProfileQuota("business", 3).maxAllowed).toBe(3);
    });

    it("protects system reserved usernames against claim attempts", () => {
      const reserved = [
        "admin",
        "moderator",
        "pricing",
        "features",
        "about",
        "contact",
        "terms",
        "privacy",
        "tools",
        "dashboard",
        "api",
        "support",
        "help",
      ];

      for (const name of reserved) {
        const val = validateUsername(name);
        expect(val.ok).toBe(false);
        if (!val.ok) {
          expect(val.message).toMatch(/reserved/i);
        }
      }

      for (const routePrefix of [
        "moderator",
        "contact",
        "terms",
        "privacy",
        "refund-policy",
        "cookie-policy",
        "r",
        "s",
        "d",
      ]) {
        expect(RESERVED_USERNAMES).toContain(routePrefix);
      }
    });

    it("rejects invalid username formats (uppercase, hyphens, non-alphanumeric, out of range)", () => {
      expect(validateUsername("UPPERCASE").ok).toBe(false);
      expect(validateUsername("has-hyphens").ok).toBe(false);
      expect(validateUsername("has space").ok).toBe(false);
      expect(validateUsername("ab").ok).toBe(false); // < 3 chars
      expect(validateUsername("a".repeat(31)).ok).toBe(false); // > 30 chars
      expect(validateUsername("valid_name_123").ok).toBe(true);
    });
  });

  // =========================================================================
  // 5. Rate-Limiting Simulation (hit_rate & Daily Hashed IP)
  // =========================================================================
  describe("5. Rate-Limiting Simulation (hit_rate & Daily Hashed IP)", () => {
    async function simulateIpHash(scope: string, ip: string, date: string): Promise<string> {
      const buf = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(`${scope}:${ip}:${date}`),
      );
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 32);
    }

    it("computes deterministic, salted daily IP hashes for rate-limiting", async () => {
      const hash1 = await simulateIpHash("ev:profile_1", "192.168.1.1", "2026-11-17");
      const hash2 = await simulateIpHash("ev:profile_1", "192.168.1.1", "2026-11-17");
      expect(hash1).toBe(hash2);
      expect(hash1.length).toBe(32);
    });

    it("rotates hashes across dates to prevent long-term visitor tracking", async () => {
      const day1 = await simulateIpHash("ev:profile_1", "192.168.1.1", "2026-11-17");
      const day2 = await simulateIpHash("ev:profile_1", "192.168.1.1", "2026-11-18");
      expect(day1).not.toBe(day2);
    });

    it("differentiates visitor IPs and profile scopes", async () => {
      const ipA = await simulateIpHash("ev:profile_1", "192.168.1.1", "2026-11-17");
      const ipB = await simulateIpHash("ev:profile_1", "192.168.1.2", "2026-11-17");
      const profile2 = await simulateIpHash("ev:profile_2", "192.168.1.1", "2026-11-17");

      expect(ipA).not.toBe(ipB);
      expect(ipA).not.toBe(profile2);
    });

    it("simulates hit_rate bucket counter enforcement correctly", () => {
      // Simulation of Supabase hit_rate RPC sliding window behavior
      const rateLimitStore = new Map<string, number>();

      function simulateHitRate(key: string, limit: number): boolean {
        const current = rateLimitStore.get(key) || 0;
        if (current >= limit) {
          return false;
        }
        rateLimitStore.set(key, current + 1);
        return true;
      }

      const clientKey = "test_client_key_123";
      // Allow up to 5 requests (e.g., lead submission limit)
      for (let i = 0; i < 5; i++) {
        expect(simulateHitRate(clientKey, 5)).toBe(true);
      }
      // 6th request must be rejected
      expect(simulateHitRate(clientKey, 5)).toBe(false);
      expect(simulateHitRate(clientKey, 5)).toBe(false);
    });
  });

  // =========================================================================
  // 6. Download Token Tampering and Expiration Checks
  // =========================================================================
  describe("6. Download Token Tampering and Expiration Checks", () => {
    const testSecret = "monetization_secret_key_32_bytes_test";

    it("validates genuine download tokens within active 15-minute window", () => {
      const token = generateDownloadToken(
        "order_777",
        "prod_888",
        "customer@qrslice.com",
        15 * 60 * 1000,
        testSecret,
      );

      const result = verifyDownloadToken(token, testSecret);
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.payload.orderId).toBe("order_777");
        expect(result.payload.productId).toBe("prod_888");
        expect(result.payload.buyerEmail).toBe("customer@qrslice.com");
        expect(result.payload.exp).toBeGreaterThan(Date.now());
      }
    });

    it("rejects token when orderId or productId is tampered in payload", () => {
      const token = generateDownloadToken(
        "order_777",
        "prod_888",
        "customer@qrslice.com",
        15 * 60 * 1000,
        testSecret,
      );

      const [payloadPart, sig] = token.split(".");
      expect(payloadPart).toBeDefined();
      const decoded = JSON.parse(Buffer.from(payloadPart!, "base64url").toString("utf-8"));
      // Attacker attempts to change orderId to download another order's file
      decoded.orderId = "order_evil_999";
      const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString("base64url");
      const tamperedToken = `${tamperedPayload}.${sig}`;

      const res = verifyDownloadToken(tamperedToken, testSecret);
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.error).toMatch(/invalid token signature/i);
      }
    });

    it("rejects expired download tokens (past 15-minute window)", () => {
      // Expired 5 seconds ago
      const expiredToken = generateDownloadToken(
        "order_777",
        "prod_888",
        "customer@qrslice.com",
        -5000,
        testSecret,
      );

      const res = verifyDownloadToken(expiredToken, testSecret);
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.error).toMatch(/expired/i);
      }
    });

    it("rejects malformed tokens gracefully", () => {
      expect(verifyDownloadToken("", testSecret).valid).toBe(false);
      expect(verifyDownloadToken("no-dots-here", testSecret).valid).toBe(false);
      expect(verifyDownloadToken("part1.part2.part3", testSecret).valid).toBe(false);
      expect(verifyDownloadToken(null as any, testSecret).valid).toBe(false);
    });
  });
});
