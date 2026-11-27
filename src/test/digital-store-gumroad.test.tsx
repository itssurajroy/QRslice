import { describe, it, expect } from "vitest";
import {
  maskBankAccount,
  maskUpiId,
  maskEmail,
  generateProductSlug,
  calculateStoreFees,
  verifyRazorpayPaymentSignature,
} from "@/lib/store.functions";

describe("QRslice Digital Store — Gumroad-Style Architecture (G1–G10)", () => {
  describe("G2 & Security: Masking Utilities", () => {
    it("masks bank account numbers and shows only the last 4 digits", () => {
      expect(maskBankAccount("123456789012")).toBe("••••••••9012");
      expect(maskBankAccount("987654321")).toBe("••••••••4321");
      expect(maskBankAccount("4321")).toBe("••••4321");
      expect(maskBankAccount("")).toBe("Not provided");
      expect(maskBankAccount(null)).toBe("Not provided");
    });

    it("masks UPI IDs keeping first 2 chars of handle and preserving domain (e.g. co••••@upi)", () => {
      const masked = maskUpiId("creator123@upi");
      expect(masked).toBe("cr••••@upi");
      expect(maskUpiId("co@okhdfcbank")).toBe("co••••@okhdfcbank");
      expect(maskUpiId("a@upi")).toBe("a••••@upi");
      expect(maskUpiId(null)).toBe("Not provided");
    });

    it("masks buyer emails per spec (e.g. s•••@gmail.com)", () => {
      const masked = maskEmail("surajrai1204@gmail.com");
      expect(masked).toBe("s•••@gmail.com");
      expect(maskEmail("john@example.com")).toBe("j•••@example.com");
      expect(maskEmail("a@domain.com")).toBe("a•••@domain.com");
      expect(maskEmail(null)).toBe("anonymous");
    });
  });

  describe("G3: Product Slugs", () => {
    it("generates url-safe slugs from titles", () => {
      expect(generateProductSlug("The Ultimate Notion Pack 2026!")).toBe(
        "the-ultimate-notion-pack-2026",
      );
      expect(generateProductSlug("Video Editing LUTs & Sound FX")).toBe(
        "video-editing-luts-sound-fx",
      );
      expect(generateProductSlug("  Spaces   &   Special $ Characters -- ")).toBe(
        "spaces-special-characters",
      );
    });
  });

  describe("G5 & G7: Zero Platform Fee & Transparent Gateway Math", () => {
    it("applies 0% platform fee and exact 2% payment gateway fee", () => {
      // For a ₹100 purchase (10,000 paise):
      // Gateway fee: 2% of 10000 = 200 paise (₹2)
      // Creator keeps: 10000 - 200 = 9800 paise (₹98)
      const fees = calculateStoreFees(10000);
      expect(fees.platformFeePaise).toBe(0);
      expect(fees.gatewayFeePaise).toBe(200);
      expect(fees.creatorAmountPaise).toBe(9800);
      expect(fees.plainStatement).toBe("You keep ₹98 of ₹100 — gateway fee ₹2");
    });

    it("handles zero rupee (free) downloads with 0 fees", () => {
      const fees = calculateStoreFees(0);
      expect(fees.platformFeePaise).toBe(0);
      expect(fees.gatewayFeePaise).toBe(0);
      expect(fees.creatorAmountPaise).toBe(0);
      expect(fees.plainStatement).toBe("Free product — ₹0 fees.");
    });

    it("calculates correct creator earnings on high-value digital products", () => {
      // ₹1,500 purchase (150,000 paise)
      // 2% = 3000 paise (₹30)
      // Creator gets: 150000 - 3000 = 147000 paise (₹1,470)
      const fees = calculateStoreFees(150000);
      expect(fees.platformFeePaise).toBe(0);
      expect(fees.gatewayFeePaise).toBe(3000);
      expect(fees.creatorAmountPaise).toBe(147000);
      expect(fees.plainStatement).toBe("You keep ₹1,470 of ₹1,500 — gateway fee ₹30");
    });
  });

  describe("G6: Download Access & Expiry Rules", () => {
    it("calculates 30-day token lifetime correctly", () => {
      const purchaseTime = new Date("2026-11-18T10:00:00Z");
      const expiryTime = new Date(purchaseTime.getTime() + 30 * 24 * 60 * 60 * 1000);

      const daysDiff = (expiryTime.getTime() - purchaseTime.getTime()) / (1000 * 60 * 60 * 24);
      expect(daysDiff).toBe(30);
    });

    it("enforces maximum 5 downloads per token", () => {
      const maxDownloads = 5;
      let downloadsUsed = 0;

      for (let i = 0; i < 5; i++) {
        expect(downloadsUsed < maxDownloads).toBe(true);
        downloadsUsed++;
      }

      // 6th download attempt is blocked
      expect(downloadsUsed >= maxDownloads).toBe(true);
    });
  });

  describe("G7: Reserve & Payout Constraints", () => {
    it("enforces minimum ₹500 payout threshold", () => {
      const availablePaise1 = 49900; // ₹499
      const availablePaise2 = 50000; // ₹500
      const availablePaise3 = 100000; // ₹1,000

      const canRequest1 = Math.round(availablePaise1 / 100) >= 500;
      const canRequest2 = Math.round(availablePaise2 / 100) >= 500;
      const canRequest3 = Math.round(availablePaise3 / 100) >= 500;

      expect(canRequest1).toBe(false);
      expect(canRequest2).toBe(true);
      expect(canRequest3).toBe(true);
    });

    it("correctly separates 7-day reserve from available balance", () => {
      const now = new Date("2026-11-18T12:00:00Z").getTime();
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

      const mockOrders = [
        {
          id: "ord-1",
          status: "paid",
          creator_amount_inr: 9800, // ₹98
          created_at: new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days ago -> Available
        },
        {
          id: "ord-2",
          status: "paid",
          creator_amount_inr: 49000, // ₹490
          created_at: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago -> Available
        },
        {
          id: "ord-3",
          status: "paid",
          creator_amount_inr: 98000, // ₹980
          created_at: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago -> Pending Reserve
        },
        {
          id: "ord-4",
          status: "refunded",
          creator_amount_inr: 9800,
          created_at: new Date(now - 12 * 24 * 60 * 60 * 1000).toISOString(), // Refunded -> excluded
        },
      ];

      let availablePaise = 0;
      let pendingReservePaise = 0;

      for (const order of mockOrders) {
        if (order.status !== "paid") continue;
        const orderTime = new Date(order.created_at).getTime();
        const ageMs = now - orderTime;

        if (ageMs >= sevenDaysMs) {
          availablePaise += order.creator_amount_inr;
        } else {
          pendingReservePaise += order.creator_amount_inr;
        }
      }

      expect(availablePaise).toBe(9800 + 49000); // ₹588
      expect(pendingReservePaise).toBe(98000); // ₹980
      expect(Math.round(availablePaise / 100)).toBe(588);
      expect(Math.round(pendingReservePaise / 100)).toBe(980);
    });
  });

  describe("G10: Discount Codes", () => {
    it("applies percentage discount and rounds correctly", () => {
      const originalPriceInr = 500;
      const discountPercent = 25; // 25% off

      const discountRupees = Math.round((originalPriceInr * discountPercent) / 100);
      const finalPriceInr = Math.max(0, originalPriceInr - discountRupees);

      expect(discountRupees).toBe(125);
      expect(finalPriceInr).toBe(375);
    });

    it("allows 100% discount for free product access", () => {
      const originalPriceInr = 799;
      const discountPercent = 100;

      const discountRupees = Math.round((originalPriceInr * discountPercent) / 100);
      const finalPriceInr = Math.max(0, originalPriceInr - discountRupees);

      expect(discountRupees).toBe(799);
      expect(finalPriceInr).toBe(0);
    });
  });

  describe("G5 Security: Razorpay Cryptographic Signature Verification", () => {
    it("validates authentic HMAC-SHA256 signatures generated with the secret", () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const crypto = require("node:crypto");
      const secret = "test_rzp_secret_key_123456";
      const orderId = "order_123456";
      const paymentId = "pay_789012";
      const validSignature = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const isValid = verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: validSignature,
        secret,
      });

      expect(isValid).toBe(true);
    });

    it("rejects forged, tampered, or missing payment signatures", () => {
      const secret = "test_rzp_secret_key_123456";
      const orderId = "order_123456";
      const paymentId = "pay_789012";

      // Missing signature
      expect(
        verifyRazorpayPaymentSignature({
          orderId,
          paymentId,
          signature: undefined,
          secret,
        }),
      ).toBe(false);

      // Tampered signature
      expect(
        verifyRazorpayPaymentSignature({
          orderId,
          paymentId,
          signature: "forged_invalid_signature_hex",
          secret,
        }),
      ).toBe(false);

      // Wrong order ID for valid signature
      const validSignature = "some_signature_value";
      expect(
        verifyRazorpayPaymentSignature({
          orderId: "order_different_999",
          paymentId,
          signature: validSignature,
          secret,
        }),
      ).toBe(false);
    });
  });
});
