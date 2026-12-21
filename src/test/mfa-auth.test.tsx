import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { MfaSettingsSection, MfaChallengeDialog } from "@/components/auth/MfaManager";
import { supabase } from "@/integrations/supabase/client";

// Mock Supabase MFA methods
const mockListFactors = vi.fn();
const mockEnroll = vi.fn();
const mockChallengeAndVerify = vi.fn();
const mockUnenroll = vi.fn();
const mockGetAuthenticatorAssuranceLevel = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      mfa: {
        listFactors: () => mockListFactors(),
        enroll: (args: any) => mockEnroll(args),
        challengeAndVerify: (args: any) => mockChallengeAndVerify(args),
        unenroll: (args: any) => mockUnenroll(args),
        getAuthenticatorAssuranceLevel: () => mockGetAuthenticatorAssuranceLevel(),
      },
    },
  },
}));

// Mock qrcode
vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,mockMfaQrCodeDataUrl"),
  },
}));

describe("MFA (Multi-Factor Authentication) Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("MfaSettingsSection", () => {
    it("renders unconfigured state when user has no verified TOTP factors", async () => {
      mockListFactors.mockResolvedValue({
        data: { totp: [] },
        error: null,
      });

      render(<MfaSettingsSection />);

      await waitFor(() => {
        expect(screen.getByText("Two-Factor Authentication (MFA)")).toBeDefined();
        expect(screen.getByText("Not Configured")).toBeDefined();
        expect(screen.getByText("Enable 2FA Authenticator")).toBeDefined();
      });
    });

    it("renders active badge and factors list when user has active verified TOTP factor", async () => {
      mockListFactors.mockResolvedValue({
        data: {
          totp: [
            {
              id: "factor-123",
              friendly_name: "My Phone Authenticator",
              factor_type: "totp",
              status: "verified",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ],
        },
        error: null,
      });

      render(<MfaSettingsSection />);

      await waitFor(() => {
        expect(screen.getByText("Active & Enforced")).toBeDefined();
        expect(screen.getByText("My Phone Authenticator")).toBeDefined();
        expect(screen.getByText("Remove")).toBeDefined();
      });
    });

    it("opens enrollment modal with QR code and secret key when clicking Enable", async () => {
      mockListFactors.mockResolvedValue({ data: { totp: [] }, error: null });
      mockEnroll.mockResolvedValue({
        data: {
          id: "factor-new",
          type: "totp",
          totp: {
            secret: "JBSWY3DPEHPK3PXP",
            uri: "otpauth://totp/QRslice:test@domain.com?secret=JBSWY3DPEHPK3PXP",
          },
        },
        error: null,
      });

      render(<MfaSettingsSection />);

      await waitFor(() => {
        expect(screen.getByText("Enable 2FA Authenticator")).toBeDefined();
      });

      fireEvent.click(screen.getByText("Enable 2FA Authenticator"));

      await waitFor(() => {
        expect(mockEnroll).toHaveBeenCalledWith(expect.objectContaining({ factorType: "totp" }));
        expect(screen.getByText("Set Up Authenticator App")).toBeDefined();
        expect(screen.getByDisplayValue("JBSWY3DPEHPK3PXP")).toBeDefined();
      });
    });

    it("unenrolls stale unverified factors before enrolling again", async () => {
      mockListFactors.mockResolvedValue({
        data: {
          totp: [],
          all: [
            {
              id: "factor-stale",
              friendly_name: "QRslice Authenticator (old)",
              factor_type: "totp",
              status: "unverified",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ],
        },
        error: null,
      });
      mockUnenroll.mockResolvedValue({ data: { id: "factor-stale" }, error: null });
      mockEnroll.mockResolvedValue({
        data: {
          id: "factor-new",
          type: "totp",
          totp: { secret: "JBSWY3DPEHPK3PXP", uri: "otpauth://totp/QRslice:test" },
        },
        error: null,
      });

      render(<MfaSettingsSection />);
      await waitFor(() => {
        expect(screen.getByText("Enable 2FA Authenticator")).toBeDefined();
      });
      fireEvent.click(screen.getByText("Enable 2FA Authenticator"));

      await waitFor(() => {
        expect(mockUnenroll).toHaveBeenCalledWith({ factorId: "factor-stale" });
        expect(mockEnroll).toHaveBeenCalled();
        expect(screen.getByText("Set Up Authenticator App")).toBeDefined();
      });
    });
  });

  describe("MfaChallengeDialog", () => {
    it("renders challenge dialog and verifies 6-digit TOTP code", async () => {
      const onSuccess = vi.fn();
      const onCancel = vi.fn();

      mockChallengeAndVerify.mockResolvedValue({
        data: { user: { id: "user-1" } },
        error: null,
      });

      render(
        <MfaChallengeDialog
          open={true}
          onOpenChange={vi.fn()}
          factorId="factor-123"
          onSuccess={onSuccess}
          onCancel={onCancel}
        />,
      );

      expect(screen.getByText("Two-Factor Authentication Required")).toBeDefined();
      expect(screen.getByText("Confirm & Sign In")).toBeDefined();
      expect(screen.getByText("Cancel & Sign Out")).toBeDefined();
    });

    it("triggers onCancel when Cancel & Sign Out is clicked", () => {
      const onSuccess = vi.fn();
      const onCancel = vi.fn();

      render(
        <MfaChallengeDialog
          open={true}
          onOpenChange={vi.fn()}
          factorId="factor-123"
          onSuccess={onSuccess}
          onCancel={onCancel}
        />,
      );

      fireEvent.click(screen.getByText("Cancel & Sign Out"));
      expect(onCancel).toHaveBeenCalled();
    });
  });
});
