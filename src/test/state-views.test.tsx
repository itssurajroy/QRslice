import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  EmptyState,
  ErrorView,
  NotFoundView,
  POPULAR_TOOLS,
  PagePending,
  QrCodePending,
  QrMotif,
  ToolsPending,
} from "@/components/states/StateViews";
import { renderErrorPage } from "@/lib/error-page";

// The state surfaces only need Link + useRouter from the router; a
// plain anchor keeps the test free of a full route tree.
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useRouter: () => ({ invalidate: vi.fn() }),
}));

vi.mock("@/components/Logo", () => ({
  Logo: () => <span>QRslice</span>,
}));

describe("state surfaces", () => {
  it("popular tools point at real tool routes", () => {
    expect(POPULAR_TOOLS.length).toBeGreaterThanOrEqual(6);
    for (const tool of POPULAR_TOOLS) {
      expect(tool.href).toMatch(/^\/tools\/[a-z0-9-]+$/);
      expect(tool.name.length).toBeGreaterThan(0);
    }
    expect(new Set(POPULAR_TOOLS.map((tool) => tool.href)).size).toBe(POPULAR_TOOLS.length);
  });

  it("404 offers home, tool search and popular tools, and filters them", () => {
    render(<NotFoundView variant="route" />);
    expect(screen.getByRole("heading", { name: "This page isn't here." })).toBeTruthy();
    expect(screen.getByRole("link", { name: /go home/i }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: /menu qr/i })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search popular tools"), {
      target: { value: "wifi" },
    });
    expect(screen.getByRole("link", { name: /wifi qr/i })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /menu qr/i })).toBeNull();

    fireEvent.change(screen.getByLabelText("Search popular tools"), {
      target: { value: "zzzz" },
    });
    expect(screen.getByText(/no popular tool matches/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: /browse all tools/i })).toBeTruthy();
  });

  it("profile 404 invites claiming the name, hosted 404 does not", () => {
    const { unmount } = render(<NotFoundView variant="profile" />);
    expect(screen.getByRole("link", { name: /create your own page/i })).toBeTruthy();
    unmount();
    render(<NotFoundView variant="hosted" />);
    expect(screen.getByRole("heading", { name: "This page isn't live." })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /create your own page/i })).toBeNull();
  });

  it("error view offers retry, home and report without leaking the error", () => {
    const reset = vi.fn();
    render(<ErrorView error={new Error("secret internals")} reset={reset} />);
    expect(screen.queryByText(/secret internals/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: /go home/i }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: /report this/i }).getAttribute("href")).toBe(
      "/contact",
    );
  });

  it("empty state and pending skeletons announce themselves", () => {
    const { unmount } = render(
      <EmptyState title="No items yet" description="Add your first item." />,
    );
    expect(screen.getByRole("status").textContent).toContain("No items yet");
    unmount();

    render(<PagePending />);
    expect(screen.getByRole("status", { name: "Loading your page" })).toBeTruthy();
    unmount();

    render(<ToolsPending />);
    expect(screen.getByRole("status", { name: "Loading tools" })).toBeTruthy();
    unmount();

    render(<QrCodePending />);
    expect(screen.getByRole("status", { name: "Loading this QR code" })).toBeTruthy();
  });

  it("QR motif is decorative and the server error page is branded", () => {
    const { container } = render(<QrMotif />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");

    const html = renderErrorPage();
    expect(html).toContain("#5738f5");
    expect(html).toContain("Try again");
    expect(html).toContain('href="/contact"');
    expect(html).toContain("noindex");
  });
});
