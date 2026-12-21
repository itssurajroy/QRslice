import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route } from "@/routes/_authenticated/dashboard/templates";

// Mock Supabase
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ neq: () => Promise.resolve({ data: [] }) }) }),
      insert: () => Promise.resolve({ error: null }),
      update: () => ({ eq: () => Promise.resolve({ error: null }) }),
      delete: () => ({ in: () => Promise.resolve({ error: null }) }),
    }),
  },
}));

// Mock dashboard hooks
vi.mock("@/lib/dashboard", () => ({
  useProfile: () => ({
    id: "test-profile-id",
    username: "testcreator",
    display_name: "Test Creator",
    theme: "violet",
    plan: "free",
    upi_id: "test@upi",
    verified_badge: "blue",
  }),
  useDash: () => ({
    flashSaved: vi.fn(),
  }),
  blocksQuery: () => ({
    queryKey: ["blocks", "test-profile-id"],
    queryFn: () => Promise.resolve([]),
  }),
  SAVE_ERROR: "Failed to save",
}));

// Mock TanStack router navigation
vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual("@tanstack/react-router");
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

describe("Templates Gallery Suite", () => {
  const renderGallery = () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const Component = Route.options.component!;
    return render(
      <QueryClientProvider client={qc}>
        <Component />
      </QueryClientProvider>,
    );
  };

  it("renders the gallery title, category pills, and search bar", () => {
    renderGallery();
    expect(screen.getByRole("heading", { name: "Templates" })).toBeDefined();
    expect(screen.getByText("Starter layouts")).toBeDefined();
    expect(screen.getByPlaceholderText(/Search templates/i)).toBeDefined();
    expect(screen.getByText("All Templates")).toBeDefined();
    expect(screen.getByText("Free Plan")).toBeDefined();
    expect(screen.getByText("Pro Templates")).toBeDefined();
  });

  it("renders visual template cards including Musician, Fitness, and Creator", () => {
    renderGallery();
    expect(screen.getByText("Musician & Band")).toBeDefined();
    expect(screen.getByText("Fitness Coach")).toBeDefined();
    expect(screen.getByText("Content Creator")).toBeDefined();
    expect(screen.getByText("Cafe & Bakery")).toBeDefined();
    expect(screen.getByText("Gamer & Live Streamer")).toBeDefined();
  });

  it("filters templates when clicking category pills", () => {
    renderGallery();
    const freeFilterBtn = screen.getByRole("button", { name: /Free Plan/i });
    fireEvent.click(freeFilterBtn);

    // Free templates are visible
    expect(screen.getByText("Musician & Band")).toBeDefined();
    expect(screen.getByText("Fitness Coach")).toBeDefined();
    expect(screen.getByText("Content Creator")).toBeDefined();

    // Pro-only template should not be visible under Free filter
    expect(screen.queryByText("Cafe & Bakery")).toBeNull();
  });

  it("searches templates dynamically by keyword", () => {
    renderGallery();
    const searchInput = screen.getByPlaceholderText(/Search templates/i);
    fireEvent.change(searchInput, { target: { value: "streamer" } });

    expect(screen.getByText("Gamer & Live Streamer")).toBeDefined();
    expect(screen.queryByText("Musician & Band")).toBeNull();
  });

  it("displays empty state with reset button when search finds no results", () => {
    renderGallery();
    const searchInput = screen.getByPlaceholderText(/Search templates/i);
    fireEvent.change(searchInput, { target: { value: "nonexistentniche12345" } });

    expect(screen.getByText("No matching templates found")).toBeDefined();
    const resetBtn = screen.getByRole("button", { name: /Reset All Filters/i });
    expect(resetBtn).toBeDefined();

    fireEvent.click(resetBtn);
    expect(screen.getByText("Musician & Band")).toBeDefined();
  });

  it("opens live interactive preview modal with device switcher when Preview clicked", () => {
    renderGallery();
    // Starter-layout cards use "Preview <name> template" aria labels;
    // theme cards use "Preview <name> theme".
    fireEvent.click(screen.getByRole("button", { name: /Preview Musician & Band template/i }));

    // Modal opens
    expect(screen.getByText(/Musician & Band Preview/)).toBeDefined();
    expect(screen.getByRole("button", { name: /Mobile/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Tablet/i })).toBeDefined();
  }, 15000);

  it("shows a generous free theme set and gates Pro themes for free users", () => {
    renderGallery();
    expect(screen.getByText("Themes")).toBeDefined();
    // Free themes, including previously-Pro classics
    expect(screen.getByRole("button", { name: /Preview Midnight theme/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Preview Porcelain theme/i })).toBeDefined();
    // Selecting a Pro theme offers the upgrade instead of applying it
    fireEvent.click(screen.getByRole("button", { name: /Preview Aurora theme/i }));
    expect(screen.getByRole("button", { name: /Apply with Pro/i })).toBeDefined();
  }, 20000);
});
