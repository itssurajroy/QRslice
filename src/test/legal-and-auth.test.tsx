import { describe, expect, it, vi, beforeEach } from "vitest";
import { render as rtlRender, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_SETTINGS } from "@/lib/site-settings";

// Pages now read site settings via react-query (provided by the app root
// in production), so tests render inside a QueryClientProvider.
function render(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  // Seed the public site-settings query with the built-in defaults (the
  // same fallback useSiteSettings renders while loading) so no server
  // function runs in tests.
  queryClient.setQueryData(["public-site-settings"], {
    integrations: DEFAULT_SETTINGS.integrations,
    site: DEFAULT_SETTINGS.site,
    plans: DEFAULT_SETTINGS.plans,
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return rtlRender(ui, { wrapper });
}
import React from "react";

// Mock global ResizeObserver for Radix UI in JSDOM
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock @tanstack/react-router
vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual("@tanstack/react-router");
  return {
    ...actual,
    Link: ({
      to,
      children,
      activeProps: _activeProps,
      ...props
    }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
      to?: string;
      activeProps?: unknown;
    }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
    useNavigate: () => vi.fn(),
    // No router is mounted in these tests; "/" keeps LegalLayout's
    // admin-override query disabled so the built-in policy text renders.
    useRouterState: (opts?: { select?: (s: { location: { pathname: string } }) => unknown }) =>
      opts?.select ? opts.select({ location: { pathname: "/" } }) : { location: { pathname: "/" } },
    createFileRoute: () => () => (comp: unknown) => comp,
  };
});

// Mock @tanstack/react-start useServerFn
vi.mock("@tanstack/react-start", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-start")>();
  return {
    ...actual,
    useServerFn: () => vi.fn().mockResolvedValue({ admin: false, suspended: false }),
  };
});

// Mock Supabase client
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockSignInWithOAuth = vi.fn();
const mockSignOut = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithOAuth: (...args: unknown[]) => mockSignInWithOAuth(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      // Password-recovery session present, so the reset form renders.
      getSession: vi
        .fn()
        .mockResolvedValue({ data: { session: { user: { id: "user-123" } } }, error: null }),
      updateUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-123" } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

import { TermsPage } from "@/routes/terms";
import { PrivacyPage } from "@/routes/privacy";
import { RefundPolicyPage } from "@/routes/refund-policy";
import { CookiePolicyPage } from "@/routes/cookie-policy";
import { ContactPage } from "@/routes/contact";
import { CookieConsentBanner, openCookiePreferences } from "@/components/legal/CookieConsentBanner";
import {
  AuthShell,
  PasswordInput,
  PasswordStrengthMeter,
  GoogleOAuthButton,
} from "@/components/AuthShell";
import { SignIn } from "@/routes/sign-in";
import { SignUp } from "@/routes/sign-up";
import { Reset } from "@/routes/reset-password";
import { MarketingFooter } from "@/components/landing/MarketingNav";

describe("Legal Pages & Statutory Compliance", () => {
  it("renders Terms of Service with UPI terms and contact-form grievance route", () => {
    render(<TermsPage />);
    expect(screen.getByRole("heading", { name: "Terms of Service", level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Direct UPI Payments & Creator Tips/i)).toBeInTheDocument();
    expect(screen.getByText(/Acceptable Use Policy & Zero Tolerance/i)).toBeInTheDocument();
    // No named officer or grievance mailbox is published; the layout
    // routes questions/grievances to the contact form instead.
    expect(screen.getByText(/Questions, privacy requests, or grievances/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contact QRslice/i })).toHaveAttribute(
      "href",
      "/contact",
    );
    expect(screen.queryByText(/grievance@qrslice\.com/i)).not.toBeInTheDocument();
  });

  it("renders Privacy Policy with privacy principles, scan telemetry, and rights", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { name: "Privacy Policy", level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Digital Personal Data Protection Act, 2023/i)).toBeInTheDocument();
    expect(screen.getByText(/QR Scan Telemetry & Privacy Safeguards/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Your Privacy Rights & Choices/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Zero Password Harvesting/i)).toBeInTheDocument();
  });

  it("renders Refund & Cancellation Policy with case-by-case review & UPI disclaimers", () => {
    render(<RefundPolicyPage />);
    expect(
      screen.getByRole("heading", { name: "Refund & Cancellation Policy", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Subscription Refunds/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/case-by-case basis/i)).toBeInTheDocument();
    expect(screen.getByText(/Direct Bank Settlement Clarification/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Send a billing request/i })).toHaveAttribute(
      "href",
      "/contact",
    );
    expect(screen.queryByText(/billing@qrslice\.com/i)).not.toBeInTheDocument();
  });

  it("renders Cookie Policy with storage classification and GPC support", () => {
    render(<CookiePolicyPage />);
    expect(screen.getByRole("heading", { name: "Cookie Policy", level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Category 1: Strictly Necessary/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Detailed Storage Inventory Table/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Global Privacy Control \(GPC\)/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Manage cookie preferences" })).toBeInTheDocument();
  });

  it("renders Contact page with privacy/DMCA guidance and handles interactive form submission", async () => {
    render(<ContactPage />);
    expect(screen.getByRole("heading", { name: "Contact", level: 1 })).toBeInTheDocument();
    expect(
      screen.getByText(/Page, QR, billing, privacy, or copyright \(DMCA\)/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Privacy & DMCA contact/i)).toBeInTheDocument();
    expect(screen.getByText(/How to reach us/i)).toBeInTheDocument();

    // Fill contact form
    const nameInput = screen.getByLabelText(/Your Name/i);
    const emailInput = screen.getByLabelText(/Email address/i);
    const subjectInput = screen.getByLabelText(/Subject/i);
    const messageInput = screen.getByLabelText(/Message/i);
    const submitBtn = screen.getByRole("button", { name: /Send Message/i });

    fireEvent.change(nameInput, { target: { value: "Test Creator" } });
    fireEvent.change(emailInput, { target: { value: "creator@example.in" } });
    fireEvent.change(subjectInput, { target: { value: "Dynamic QR help" } });
    fireEvent.change(messageInput, { target: { value: "How do I link UPI to my dynamic QR?" } });

    fireEvent.click(submitBtn);

    await waitFor(
      () => {
        expect(screen.getByText(/Message received/i)).toBeInTheDocument();
        expect(screen.getByText(/Test Creator/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });
});

describe("Cookie Consent Banner & User Preferences", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders cookie banner when no preference is saved in localStorage", async () => {
    render(<CookieConsentBanner />);
    // The banner appears after initial mount delay
    await waitFor(
      () => {
        expect(screen.getByText(/Cookie & Privacy Choices/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );
  });

  it("saves preferences when 'Accept All' is clicked", async () => {
    render(<CookieConsentBanner />);
    await waitFor(
      () => {
        expect(screen.getByText(/Cookie & Privacy Choices/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );

    const acceptBtn = screen.getByRole("button", { name: /Accept All/i });
    fireEvent.click(acceptBtn);

    const stored = JSON.parse(localStorage.getItem("qrslice_cookie_consent_v1") || "{}");
    expect(stored.necessary).toBe(true);
    expect(stored.analytics).toBe(true);
    expect(stored.marketing).toBe(true);
    expect(stored.timestamp).toBeDefined();

    // Banner should close
    expect(screen.queryByText(/Cookie & Privacy Choices/i)).not.toBeInTheDocument();
  });

  it("saves only essential cookies when 'Essential Only' is clicked", async () => {
    render(<CookieConsentBanner />);
    await waitFor(
      () => {
        expect(screen.getByText(/Cookie & Privacy Choices/i)).toBeInTheDocument();
      },
      { timeout: 2000 },
    );

    const essentialBtn = screen.getByRole("button", { name: /Essential Only/i });
    fireEvent.click(essentialBtn);

    const stored = JSON.parse(localStorage.getItem("qrslice_cookie_consent_v1") || "{}");
    expect(stored.necessary).toBe(true);
    expect(stored.analytics).toBe(false);
    expect(stored.marketing).toBe(false);
  });

  it("re-opens when openCookiePreferences helper is called", async () => {
    localStorage.setItem(
      "qrslice_cookie_consent_v1",
      JSON.stringify({
        necessary: true,
        analytics: false,
        marketing: false,
        timestamp: "2026-11-17",
      }),
    );
    render(<CookieConsentBanner />);

    // Initially not open since stored in localStorage
    expect(screen.queryByText(/Cookie & Privacy Choices/i)).not.toBeInTheDocument();

    // Trigger helper
    openCookiePreferences();

    await waitFor(() => {
      expect(screen.getByText(/Cookie & Privacy Choices/i)).toBeInTheDocument();
      expect(screen.getByText(/Strictly Necessary/i)).toBeInTheDocument();
    });
  });

  it("respects Global Privacy Control (GPC) signal automatically", async () => {
    // Simulate GPC signal on navigator
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: true,
      configurable: true,
      writable: true,
    });

    render(<CookieConsentBanner />);

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem("qrslice_cookie_consent_v1") || "{}");
      expect(stored.necessary).toBe(true);
      expect(stored.analytics).toBe(false);
      expect(stored.marketing).toBe(false);
      expect(stored.gpc).toBe(true);
    });

    // Cleanup GPC property
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: undefined,
      configurable: true,
      writable: true,
    });
  });

  it("dismissing with 'X' after preferences are saved does not overwrite saved choices", async () => {
    localStorage.setItem(
      "qrslice_cookie_consent_v1",
      JSON.stringify({
        necessary: true,
        analytics: true,
        marketing: true,
        timestamp: "2026-11-17",
      }),
    );

    render(<CookieConsentBanner />);
    openCookiePreferences();

    await waitFor(() => {
      expect(screen.getByText(/Cookie & Privacy Choices/i)).toBeInTheDocument();
    });

    const closeBtn = screen.getByLabelText("Dismiss cookie notice");
    fireEvent.click(closeBtn);

    const stored = JSON.parse(localStorage.getItem("qrslice_cookie_consent_v1") || "{}");
    // Analytics and marketing should still be true!
    expect(stored.analytics).toBe(true);
    expect(stored.marketing).toBe(true);
    expect(screen.queryByText(/Cookie & Privacy Choices/i)).not.toBeInTheDocument();
  });
});

describe("Enhanced Authentication Components & Flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("PasswordInput toggles visibility state with eye button", () => {
    const handleChange = vi.fn();
    render(
      <PasswordInput
        id="test-pwd"
        value="Secret123!"
        onChange={handleChange}
        placeholder="password"
      />,
    );

    const input = screen.getByPlaceholderText("password") as HTMLInputElement;
    expect(input.type).toBe("password");

    const toggleBtn = screen.getByLabelText("Show password");
    fireEvent.click(toggleBtn);

    expect(input.type).toBe("text");
    expect(screen.getByLabelText("Hide password")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Hide password"));
    expect(input.type).toBe("password");
  });

  it("PasswordStrengthMeter correctly grades password security levels and displays all 4 criteria", () => {
    const { rerender } = render(<PasswordStrengthMeter password="weak" />);
    expect(screen.getByText(/Too weak/i)).toBeInTheDocument();
    expect(screen.getByText(/8\+ characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Upper & lower case/i)).toBeInTheDocument();
    expect(screen.getByText(/Numbers included/i)).toBeInTheDocument();
    expect(screen.getByText(/Special symbol/i)).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="Password123" />);
    expect(screen.getByText(/Good/i)).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="Super#Secure99!Pass" />);
    expect(screen.getByText(/Strong/i)).toBeInTheDocument();
  });

  it("AuthShell in centered mode renders statutory legal links in footer", () => {
    render(
      <AuthShell title="Centered Title" mode="centered">
        <div>Centered content</div>
      </AuthShell>,
    );

    expect(screen.getByText("Centered Title")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
  });

  it("GoogleOAuthButton renders with official label and responds to clicks", () => {
    const handleClick = vi.fn();
    render(<GoogleOAuthButton onClick={handleClick} text="Sign in with Google" />);

    const btn = screen.getByRole("button", { name: /Sign in with Google/i });
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("SignIn component renders split layout with honest brand panel and submits credentials", async () => {
    mockSignInWithPassword.mockResolvedValue({ error: null });

    render(<SignIn />);

    expect(screen.getByRole("heading", { name: "Welcome back", level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Your page, your QR code, one link\./i)).toBeInTheDocument();
    expect(screen.getByText(/Link-in-bio page/i)).toBeInTheDocument();
    expect(screen.getByText(/0% platform fee/i)).toBeInTheDocument();
    expect(screen.getByText(/Free plan included/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue with Google/i })).toBeInTheDocument();

    // Fill form
    const emailInput = screen.getByLabelText(/Email address/i);
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /^Sign in$/i });

    fireEvent.change(emailInput, { target: { value: "creator@qrslice.com" } });
    fireEvent.change(passwordInput, { target: { value: "MyPassword123!" } });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "creator@qrslice.com",
        password: "MyPassword123!",
      });
    });
  });

  it("SignIn displays error when account is suspended", async () => {
    mockSignInWithPassword.mockResolvedValue({
      error: { message: "User is banned from system" },
    });

    render(<SignIn />);

    const emailInput = screen.getByLabelText(/Email address/i);
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /^Sign in$/i });

    fireEvent.change(emailInput, { target: { value: "banned@qrslice.com" } });
    fireEvent.change(passwordInput, { target: { value: "secret123" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Your account is suspended/i)).toBeInTheDocument();
    });
  });

  it("SignUp enforces terms agreement checkbox before allowing submission", async () => {
    render(<SignUp />);

    expect(
      screen.getByRole("heading", { name: /Create your account/i, level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/I agree to the/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Terms of Service/i })[0]).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(screen.getAllByRole("link", { name: /Privacy Policy/i })[0]).toHaveAttribute(
      "href",
      "/privacy",
    );

    // Fill credentials WITHOUT checking agreement
    const nameInput = screen.getByLabelText(/Your name or creator brand/i);
    const emailInput = screen.getByLabelText(/Email address/i);
    const passwordInput = screen.getByPlaceholderText(/At least 8 characters/i);
    const submitBtn = screen.getByRole("button", { name: /^Create account$/i });

    fireEvent.change(nameInput, { target: { value: "Sanya Roy" } });
    fireEvent.change(emailInput, { target: { value: "sanya@creator.in" } });
    fireEvent.change(passwordInput, { target: { value: "ValidPassword123!" } });

    fireEvent.click(submitBtn);

    // Validation error must appear and supabase.auth.signUp must NOT be called
    await waitFor(() => {
      expect(
        screen.getByText(/You must agree to the Terms of Service and Privacy Policy to continue/i),
      ).toBeInTheDocument();
      expect(mockSignUp).not.toHaveBeenCalled();
    });

    // Now check the terms agreement checkbox
    const termsCheckbox = document.getElementById("terms-consent")!;
    fireEvent.click(termsCheckbox);

    mockSignUp.mockResolvedValue({
      data: { session: { user: { id: "user-123" } } },
      error: null,
    });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: "sanya@creator.in",
        password: "ValidPassword123!",
        options: {
          data: {
            full_name: "Sanya Roy",
            receive_updates: false,
            preferred_username: "sanyaroy",
          },
          emailRedirectTo: expect.stringContaining("/dashboard"),
        },
      });
    });
  });

  it("SignIn validates email syntax before submitting", async () => {
    render(<SignIn />);

    const emailInput = screen.getByLabelText(/Email address/i);
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    const submitBtn = screen.getByRole("button", { name: /^Sign in$/i });

    fireEvent.change(emailInput, { target: { value: "invalid-email" } });
    fireEvent.change(passwordInput, { target: { value: "secret123" } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument();
      expect(mockSignInWithPassword).not.toHaveBeenCalled();
    });
  });

  it("SignUp clears field errors dynamically as user corrects inputs", async () => {
    render(<SignUp />);

    const submitBtn = screen.getByRole("button", { name: /^Create account$/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Please enter your full name/i)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/Your name or creator brand/i);
    fireEvent.change(nameInput, { target: { value: "Aarav" } });

    // Error for name should disappear immediately upon typing
    expect(screen.queryByText(/Please enter your full name/i)).not.toBeInTheDocument();

    const termsCheckbox = document.getElementById("terms-consent")!;
    expect(screen.getByText(/You must agree to the Terms of Service/i)).toBeInTheDocument();

    fireEvent.click(termsCheckbox);
    // Terms error should disappear immediately upon checking
    expect(screen.queryByText(/You must agree to the Terms of Service/i)).not.toBeInTheDocument();
  });

  it("Reset password component renders PasswordInput and PasswordStrengthMeter", async () => {
    render(<Reset />);

    // Form appears once the recovery session check resolves.
    expect(
      await screen.findByRole("heading", { name: /Set a new password/i, level: 1 }),
    ).toBeInTheDocument();
    const pwInput = screen.getByPlaceholderText(/At least 8 characters/i) as HTMLInputElement;
    expect(pwInput.type).toBe("password");

    const toggleBtn = screen.getByLabelText("Show password");
    fireEvent.click(toggleBtn);
    expect(pwInput.type).toBe("text");

    fireEvent.change(pwInput, { target: { value: "StrongPass99!" } });
    expect(screen.getByText(/Password strength:/i)).toBeInTheDocument();
    expect(screen.getByText("Strong")).toBeInTheDocument();
  });
});

describe("Marketing Footer Legal Organization", () => {
  it("contains direct clickable links to all legal pages", () => {
    render(<MarketingFooter />);

    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privacy",
    );
    expect(screen.getByRole("link", { name: "Refund Policy" })).toHaveAttribute(
      "href",
      "/refund-policy",
    );
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute(
      "href",
      "/cookie-policy",
    );
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
    // Cookie preferences live inside the Cookie Policy page, not the footer.
    expect(screen.queryByRole("button", { name: "Cookie Preferences" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Manage cookie preferences" }),
    ).not.toBeInTheDocument();
  });
});
