import { describe, expect, it } from "vitest";
import {
  isValidQrTarget,
  checkColorContrast,
  buildWifiPayload,
  buildUpiPayload,
  buildWhatsAppPayload,
  buildVCardPayload,
} from "@/lib/qr-engine";

describe("QR Engine Suite", () => {
  describe("Input Validation", () => {
    it("rejects empty targets", () => {
      expect(isValidQrTarget("").ok).toBe(false);
      expect(isValidQrTarget("   ").ok).toBe(false);
    });

    it("accepts valid URL targets", () => {
      expect(isValidQrTarget("https://qrslice.com").ok).toBe(true);
    });

    it("rejects content exceeding QR capacity", () => {
      expect(isValidQrTarget("a".repeat(3000)).ok).toBe(false);
    });
  });

  describe("Color Contrast Scan Safety", () => {
    it("flags low-contrast combinations as unsafe", () => {
      const result = checkColorContrast("#777777", "#888888");
      expect(result.isSafe).toBe(false);
      expect(result.warning).toBeDefined();
    });

    it("approves high-contrast combinations as safe", () => {
      expect(checkColorContrast("#000000", "#FFFFFF").isSafe).toBe(true);
      expect(checkColorContrast("#2E1065", "#FFFFFF").isSafe).toBe(true);
    });

    it("handles transparent backgrounds safely", () => {
      expect(checkColorContrast("#000000", "transparent").isSafe).toBe(true);
    });
  });

  describe("WiFi Payload Encoding", () => {
    it("encodes standard WPA network correctly", () => {
      const payload = buildWifiPayload({
        ssid: "MyNetwork",
        password: "secretpassword",
        security: "WPA",
      });
      expect(payload).toBe("WIFI:T:WPA;S:MyNetwork;P:secretpassword;;");
    });

    it("escapes special characters in SSID and password", () => {
      const payload = buildWifiPayload({
        ssid: "Cafe;Studio,5G",
        password: "pass:word;123",
        security: "WPA",
      });
      expect(payload).toContain("S:Cafe\\;Studio\\,5G;");
      expect(payload).toContain("P:pass\\:word\\;123;");
    });

    it("supports open networks with nopass", () => {
      const payload = buildWifiPayload({
        ssid: "OpenWifi",
        security: "nopass",
      });
      expect(payload).toBe("WIFI:T:nopass;S:OpenWifi;;");
    });

    it("supports hidden network flags", () => {
      const payload = buildWifiPayload({
        ssid: "HiddenNet",
        password: "pass",
        security: "WPA",
        hidden: true,
      });
      expect(payload).toContain("H:true;");
    });
  });

  describe("UPI Payment Payload Encoding", () => {
    it("encodes standard UPI payment URI", () => {
      const payload = buildUpiPayload({
        upiId: "creator@upi",
        name: "Creator Studio",
      });
      expect(payload).toBe("upi://pay?pa=creator@upi&pn=Creator%20Studio&cu=INR");
    });

    it("encodes amount and note when provided", () => {
      const payload = buildUpiPayload({
        upiId: "store@okaxis",
        name: "Art Shop",
        amount: 499,
        note: "Sticker Pack",
      });
      expect(payload).toContain("am=499.00");
      expect(payload).toContain("tn=Sticker%20Pack");
    });
  });

  describe("WhatsApp Click-to-Chat Payload Encoding", () => {
    it("formats international number without symbols", () => {
      const payload = buildWhatsAppPayload({
        countryCode: "+91",
        phone: "98765-43210",
      });
      expect(payload).toBe("https://wa.me/919876543210");
    });

    it("encodes pre-filled inquiry text message", () => {
      const payload = buildWhatsAppPayload({
        countryCode: "+91",
        phone: "9876543210",
        message: "Hello & welcome!",
      });
      expect(payload).toBe("https://wa.me/919876543210?text=Hello%20%26%20welcome!");
    });
  });

  describe("vCard 3.0 Contact Payload Encoding", () => {
    it("generates valid standard vCard 3.0 lines", () => {
      const payload = buildVCardPayload({
        firstName: "Rohan",
        lastName: "Kapoor",
        organization: "Studio",
        title: "Creator",
        phone: "+919876543210",
        email: "rohan@example.com",
        website: "qrslice.com/rohan",
      });
      expect(payload).toContain("BEGIN:VCARD");
      expect(payload).toContain("VERSION:3.0");
      expect(payload).toContain("FN:Rohan Kapoor");
      expect(payload).toContain("N:Kapoor;Rohan;;;");
      expect(payload).toContain("ORG:Studio");
      expect(payload).toContain("TITLE:Creator");
      expect(payload).toContain("TEL;TYPE=CELL,VOICE:+919876543210");
      expect(payload).toContain("EMAIL;TYPE=PREF,INTERNET:rohan@example.com");
      expect(payload).toContain("URL:https://qrslice.com/rohan");
      expect(payload).toContain("END:VCARD");
    });
  });
});
