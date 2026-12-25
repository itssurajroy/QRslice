import { Link } from "@tanstack/react-router";
import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Menu, X, ChevronDown, ArrowRight, LayoutGrid, Instagram, Linkedin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { openAuthModal } from "@/components/auth/AuthModal";
import { TOOL_CATEGORIES, TOOL_COUNT, getToolsByPrimaryCategory } from "@/lib/tools-catalog";

// Free tools grouped by primary category from the central catalog
// (src/lib/tools-catalog.ts). The header menus show only the top tools
// per category so the panel fits the viewport with no scroll area;
// the full catalog lives on /tools behind the View all button.
const MAX_MENU_TOOLS_PER_CATEGORY = 3;
const TOOL_NAV_GROUPS = TOOL_CATEGORIES.filter((c) => c.id !== "all").map((category) => ({
  category,
  tools: getToolsByPrimaryCategory(category.id),
}));

const NAV_LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-full px-3.5 py-2.5 text-[15px] font-semibold text-[#17142B]/70 transition-colors hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50";
const NAV_LINK_ACTIVE_CLASS = "bg-[#EEEAFE] font-bold text-[#4328D9]";

type AuthState = "unknown" | "signed-in" | "signed-out";

export function MarketingNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Start as unknown so signed-in users never see a Sign in flash.
  const [authState, setAuthState] = useState<AuthState>("unknown");
  const [signingOut, setSigningOut] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  // Set when Escape returns focus to the trigger, so that focus event does
  // not immediately reopen the menu it just closed.
  const suppressFocusOpenRef = useRef(false);

  const clearToolsTimers = useCallback(() => {
    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    openTimerRef.current = null;
    closeTimerRef.current = null;
  }, []);

  // Hover intent: a short delay before opening stops the panel flashing
  // open when the cursor merely crosses the trigger, and a slightly longer
  // close delay lets the cursor travel diagonally from the trigger into
  // the panel (across the bridge gap) without flicker.
  const scheduleToolsOpen = useCallback(() => {
    clearToolsTimers();
    openTimerRef.current = window.setTimeout(() => setToolsOpen(true), 120);
  }, [clearToolsTimers]);

  const scheduleToolsClose = useCallback(() => {
    clearToolsTimers();
    closeTimerRef.current = window.setTimeout(() => setToolsOpen(false), 220);
  }, [clearToolsTimers]);

  const openToolsNow = useCallback(() => {
    clearToolsTimers();
    setToolsOpen(true);
  }, [clearToolsTimers]);

  const closeToolsNow = useCallback(() => {
    clearToolsTimers();
    setToolsOpen(false);
  }, [clearToolsTimers]);

  useEffect(() => clearToolsTimers, [clearToolsTimers]);

  const handleToolsFocus = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (suppressFocusOpenRef.current) {
      suppressFocusOpenRef.current = false;
      return;
    }
    // Keyboard focus opens the menu. A mouse click also focuses the
    // trigger in some browsers; that focus is not :focus-visible and must
    // not fight the click toggle or the hover state.
    if ((e.target as HTMLElement).matches(":focus-visible")) openToolsNow();
  };

  const handleToolsBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeToolsNow();
  };

  const handleToolsKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && toolsOpen) {
      e.stopPropagation();
      suppressFocusOpenRef.current = true;
      closeToolsNow();
      toolsTriggerRef.current?.focus();
      // If the trigger already had focus, no focus event fires to consume
      // the flag; clear it so the next genuine keyboard focus still opens.
      window.setTimeout(() => {
        suppressFocusOpenRef.current = false;
      }, 0);
    } else if (e.key === "ArrowDown" && e.target === toolsTriggerRef.current) {
      e.preventDefault();
      openToolsNow();
      // First link in the panel is the top View-all banner.
      window.requestAnimationFrame(() =>
        toolsRef.current?.querySelector<HTMLAnchorElement>("#free-tools-menu a")?.focus(),
      );
    }
  };

  useEffect(() => {
    let cancelled = false;
    const fallback = window.setTimeout(() => {
      if (!cancelled) {
        setAuthState((prev) => (prev === "unknown" ? "signed-out" : prev));
      }
    }, 4000);

    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!cancelled) {
          setAuthState(!error && data.user ? "signed-in" : "signed-out");
        }
      })
      .catch(() => {
        if (!cancelled) setAuthState("signed-out");
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState(session?.user ? "signed-in" : "signed-out");
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      // The onAuthStateChange listener updates the header UI.
      await supabase.auth.signOut();
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeToolsNow();
        setMobileOpen(false);
        setMobileToolsOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        closeToolsNow();
      }
    };
    // Sync on mount too, so a mid-page reload starts in the shrunk state.
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [closeToolsNow]);

  return (
    // Floating pill header. It stays in flow (margin-top, not fixed), so
    // page content is never hidden underneath it and no per-page spacer
    // is needed; sticky keeps the same detached offset while scrolling.
    // The header itself has no background or border, so there is no
    // stray line across the top of the page — only the pill floats.
    <header className="qs-nav-in sticky top-3 z-50 mt-3 sm:top-4 sm:mt-4">
      {/* pb compensates the pill's scrolled shrink (py-2.5 -> py-1.5) so
          the in-flow header height never changes and content below does
          not jump when the shrink triggers. */}
      <div
        className={`container-app transition-[padding] duration-300 ease-out motion-reduce:transition-none ${
          scrolled ? "pb-2" : "pb-0"
        }`}
      >
        <div
          className={`relative grid grid-cols-[1fr_auto] items-center gap-3 rounded-full border pl-5 pr-2 backdrop-blur-xl backdrop-saturate-150 transition-[padding,box-shadow,background-color,border-color] duration-300 ease-out motion-reduce:transition-none sm:pl-6 sm:pr-2.5 lg:grid-cols-[1fr_auto_1fr] ${
            scrolled
              ? "border-[#E4DEFF] bg-white/90 py-1.5 shadow-pop"
              : "border-white/70 bg-white/75 py-2.5 shadow-card"
          }`}
        >
          {/* Left: brand logo (shrinks slightly once scrolled) */}
          <div
            className={`origin-left justify-self-start transition-transform duration-300 ease-out motion-reduce:transition-none ${
              scrolled ? "scale-[0.96]" : "scale-100"
            }`}
          >
            <Logo size="md" />
          </div>

          {/* Centre: desktop navigation, truly centred by the
              1fr / auto / 1fr grid regardless of logo/CTA widths. */}
          <nav
            className="hidden items-center gap-0.5 justify-self-center lg:flex"
            aria-label="Main Navigation"
          >
            <Link
              to="/features"
              activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
              className={NAV_LINK_CLASS}
            >
              Features
            </Link>

            <Link
              to="/pricing"
              activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
              className={NAV_LINK_CLASS}
            >
              Pricing
            </Link>

            {/* Free QR Tools mega-menu: hover intent, click toggle and
                  keyboard (focus opens, Escape closes, ArrowDown jumps
                  to the View-all link). */}
            <div
              ref={toolsRef}
              onMouseEnter={scheduleToolsOpen}
              onMouseLeave={scheduleToolsClose}
              onFocus={handleToolsFocus}
              onBlur={handleToolsBlur}
              onKeyDown={handleToolsKeyDown}
            >
              <button
                ref={toolsTriggerRef}
                type="button"
                onClick={() => {
                  clearToolsTimers();
                  setToolsOpen((open) => !open);
                }}
                aria-expanded={toolsOpen}
                aria-haspopup="true"
                aria-controls="free-tools-menu"
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 ${
                  toolsOpen
                    ? "bg-[#EEEAFE] font-bold text-[#4328D9]"
                    : "text-[#17142B]/70 hover:bg-[#EEEAFE] hover:text-[#4328D9]"
                }`}
              >
                Free Tools
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    toolsOpen ? "rotate-180 text-[#5738F5]" : "text-[#17142B]/60"
                  }`}
                />
              </button>

              <div
                id="free-tools-menu"
                inert={!toolsOpen}
                data-open={toolsOpen}
                className={`qs-menu-panel absolute left-1/2 top-full z-50 w-[min(920px,calc(100vw-2rem))] -translate-x-1/2 pt-3 transition-[opacity,translate,visibility,transform] duration-200 ease-out motion-reduce:transition-none ${
                  toolsOpen
                    ? "visible translate-y-0 opacity-100"
                    : "invisible pointer-events-none translate-y-1 opacity-0"
                }`}
              >
                <div className="select-none rounded-[1.75rem] border border-[#E4DEFF] bg-white/95 p-4 shadow-pop backdrop-blur-xl backdrop-saturate-150">
                  {/* Header banner inside dropdown */}
                  <Link
                    to="/tools"
                    draggable={false}
                    onClick={closeToolsNow}
                    className="group mb-3 flex items-center justify-between gap-4 rounded-2xl bg-[#EEEAFE] px-4 py-3 text-[#17142B] transition-colors duration-200 hover:bg-[#E4DEFF] focus-visible:bg-[#E4DEFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white text-[#4328D9]">
                        <LayoutGrid className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold tracking-tight">Free tools</div>
                        <p className="text-xs text-[#4B4763]">No account needed for the basics.</p>
                      </div>
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#5738F5] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors duration-200 group-hover:bg-[#4328D9] group-focus-visible:bg-[#4328D9]">
                      {`View all ${TOOL_COUNT} tools`}
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>

                  {/* Top tools per category only, in a fixed grid with
                        no scroll area, so the whole panel fits the
                        viewport. The rest are one click away on /tools. */}
                  <div className="grid grid-cols-3 gap-x-5 gap-y-3 select-none">
                    {TOOL_NAV_GROUPS.map(({ category, tools }) => (
                      <div key={category.id}>
                        <div className="flex items-center justify-between gap-2 px-2.5 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#17142B]/60">
                          <span className="truncate">{category.label}</span>
                          <span className="shrink-0 text-[11px] font-bold normal-case tracking-normal tabular-nums text-[#4B4763]">
                            {tools.length}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          {tools.slice(0, MAX_MENU_TOOLS_PER_CATEGORY).map((tool) => {
                            const Icon = tool.icon;
                            return (
                              <Link
                                key={tool.id}
                                to={tool.href}
                                draggable={false}
                                onClick={closeToolsNow}
                                className="group flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors duration-150 hover:bg-[#EEEAFE] focus-visible:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                              >
                                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-[#EEEAFE] text-[#4328D9] transition-colors duration-150 group-hover:bg-white group-hover:text-[#5738F5] group-focus-visible:bg-white group-focus-visible:text-[#5738F5]">
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <span className="min-w-0 truncate text-sm font-bold leading-tight tracking-tight text-[#17142B] transition-colors duration-150 group-hover:text-[#4328D9] group-focus-visible:text-[#4328D9]">
                                  {tool.name}
                                </span>
                                <ArrowRight
                                  className="ml-auto h-4 w-4 flex-none text-[#5738F5] opacity-0 transition duration-150 motion-safe:-translate-x-1 motion-safe:group-hover:translate-x-0 motion-safe:group-focus-visible:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                                  aria-hidden="true"
                                />
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Prominent View all: the full catalog behind one
                        click, since the grid above shows only the top
                        tools per category. */}
                  <Link
                    to="/tools"
                    draggable={false}
                    onClick={closeToolsNow}
                    className="group mt-3 flex h-11 items-center justify-center gap-2 rounded-full bg-[#5738F5] text-[15px] font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 focus-visible:ring-offset-2"
                  >
                    {`View all ${TOOL_COUNT} tools`}
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>

            <Link
              to="/blog"
              activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
              className={NAV_LINK_CLASS}
            >
              Blog
            </Link>

            <Link
              to="/about"
              activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
              className={NAV_LINK_CLASS}
            >
              About
            </Link>

            <Link
              to="/contact"
              activeProps={{ className: NAV_LINK_ACTIVE_CLASS }}
              className={NAV_LINK_CLASS}
            >
              Contact
            </Link>
          </nav>

          {/* Right: CTA actions — render Sign in / Start free immediately
              instead of a pulsing skeleton while session status resolves,
              then swap to Dashboard / Sign out once confirmed signed in. */}
          <div className="hidden items-center gap-1.5 justify-self-end lg:flex">
            {authState === "signed-in" ? (
              <>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="min-h-11 rounded-full px-4 py-2.5 text-[15px] font-bold text-[#17142B] transition-colors hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {signingOut ? "Signing out..." : "Sign out"}
                </button>

                <Button
                  asChild
                  className="h-11 rounded-full bg-[#5738F5] px-6 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#4328D9]"
                >
                  <Link to="/dashboard" className="inline-flex items-center gap-2">
                    <span>Dashboard</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal("sign-in")}
                  className="min-h-11 rounded-full px-4 py-2.5 text-[15px] font-bold text-[#17142B] transition-colors hover:bg-[#EEEAFE] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                >
                  Sign in
                </button>

                <Button
                  type="button"
                  onClick={() => openAuthModal("sign-up")}
                  className="h-11 rounded-full bg-[#5738F5] px-6 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#4328D9]"
                >
                  <span className="inline-flex items-center gap-2">
                    <span>Start free</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </span>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="flex h-11 w-11 flex-none items-center justify-center justify-self-end rounded-full border border-[#17142B]/10 bg-white/80 text-[#17142B] transition-colors hover:bg-[#EEEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => {
              setMobileOpen(!mobileOpen);
              setMobileToolsOpen(false);
            }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="qs-menu-enter mt-2.5 max-h-[calc(100dvh-6.5rem)] overflow-y-auto overscroll-contain rounded-[1.75rem] border border-[#E4DEFF] bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-pop backdrop-blur-xl backdrop-saturate-150 select-none [scrollbar-color:#C9BFFB_transparent] [scrollbar-width:thin] [touch-action:pan-y] lg:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              <Link
                to="/features"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-bold tracking-tight text-[#17142B] transition-colors hover:bg-[#EEEAFE]/70"
              >
                Features
                <ArrowRight className="h-4 w-4 text-[#5738F5]" />
              </Link>

              <Link
                to="/pricing"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-bold tracking-tight text-[#17142B] transition-colors hover:bg-[#EEEAFE]/70"
              >
                <span>Pricing</span>
                <ArrowRight className="h-4 w-4 text-[#5738F5]" />
              </Link>

              {/* Mobile Free Tools: accordion with the top tools per
                  category, View all pinned at the top when expanded. */}
              <div className="my-1.5 rounded-xl bg-[#EEEAFE]/60 p-3">
                <button
                  type="button"
                  aria-expanded={mobileToolsOpen}
                  aria-controls="mobile-free-tools"
                  onClick={() => setMobileToolsOpen((open) => !open)}
                  className="flex min-h-11 w-full items-center justify-between rounded-2xl px-3 text-left transition-colors duration-150 hover:bg-white/70 focus-visible:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4328D9]">
                    {`Free Tools (${TOOL_COUNT})`}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 flex-none text-[#5738F5] transition-transform duration-200 ${
                      mobileToolsOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id="mobile-free-tools"
                  data-open={mobileToolsOpen}
                  inert={!mobileToolsOpen}
                  aria-hidden={!mobileToolsOpen}
                  className="qs-accordion"
                >
                  <div>
                    <div className="pt-2">
                      <Link
                        to="/tools"
                        draggable={false}
                        onClick={() => setMobileOpen(false)}
                        className="group mb-3 flex h-12 items-center justify-center gap-2 rounded-lg bg-[#5738F5] text-[15px] font-bold text-white transition-colors duration-200 hover:bg-[#4328D9] focus-visible:bg-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50 focus-visible:ring-offset-2"
                      >
                        {`View all ${TOOL_COUNT} tools`}
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                      {TOOL_NAV_GROUPS.map(({ category, tools }) => (
                        <div key={category.id} className="mb-3 last:mb-0">
                          <div className="flex items-center justify-between gap-2 px-1.5 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#17142B]/60">
                            <span className="truncate">{category.label}</span>
                            <span className="shrink-0 text-[11px] font-bold normal-case tracking-normal tabular-nums text-[#4B4763]">
                              {tools.length}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                            {tools.slice(0, 4).map((tool) => {
                              const Icon = tool.icon;
                              return (
                                <Link
                                  key={tool.id}
                                  to={tool.href}
                                  draggable={false}
                                  onClick={() => setMobileOpen(false)}
                                  className="group flex min-h-11 items-center gap-2.5 rounded-2xl bg-white/70 px-3 py-2.5 text-sm font-semibold text-[#17142B] transition-colors duration-150 hover:bg-white hover:text-[#4328D9] focus-visible:bg-white focus-visible:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/50"
                                >
                                  <Icon
                                    className="h-4 w-4 flex-none text-[#5738F5] transition-transform duration-150 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{tool.name}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <Link
                to="/blog"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-bold tracking-tight text-[#17142B] transition-colors hover:bg-[#EEEAFE]/70"
              >
                Blog
                <ArrowRight className="h-4 w-4 text-[#5738F5]" />
              </Link>

              <Link
                to="/about"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-bold tracking-tight text-[#17142B] transition-colors hover:bg-[#EEEAFE]/70"
              >
                About
                <ArrowRight className="h-4 w-4 text-[#5738F5]" />
              </Link>

              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-bold tracking-tight text-[#17142B] transition-colors hover:bg-[#EEEAFE]/70"
              >
                Contact
                <ArrowRight className="h-4 w-4 text-[#5738F5]" />
              </Link>

              {/* Mobile Auth CTAs */}
              <div className="mt-3 flex flex-col gap-2.5 border-t border-[#17142B]/10 pt-4">
                {authState === "unknown" ? (
                  <div
                    aria-hidden="true"
                    className="h-12 w-full animate-pulse rounded-lg bg-[#EEEAFE]/80"
                  />
                ) : authState === "signed-in" ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="h-12 w-full justify-center rounded-lg border-[#17142B]/15 text-base font-bold text-[#17142B] hover:bg-[#EEEAFE]"
                    >
                      {signingOut ? "Signing out..." : "Sign out"}
                    </Button>
                    <Button
                      asChild
                      className="h-12 w-full justify-center rounded-lg bg-[#5738F5] text-base font-bold text-white"
                    >
                      <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                        Dashboard
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setMobileOpen(false);
                        openAuthModal("sign-in");
                      }}
                      className="h-12 w-full justify-center rounded-lg border-[#17142B]/15 text-base font-bold text-[#17142B] hover:bg-[#EEEAFE]"
                    >
                      Sign In
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        openAuthModal("sign-up");
                      }}
                      className="h-12 w-full justify-center rounded-lg bg-[#5738F5] text-base font-bold text-white"
                    >
                      Start free
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

const FOOTER_LINK_CLASS =
  "flex min-h-11 items-center rounded-md text-sm font-medium text-[#4B4763] transition-colors hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/40 lg:min-h-9";
const FOOTER_HEADING_CLASS = "text-xs font-bold uppercase tracking-[0.16em] text-[#4328D9]";

// Footer link columns. Every destination is a real route: Templates and
// Dynamic QR live in the dashboard (there is no public templates page),
// and there is no DMCA page, so Legal does not invent one.
const FOOTER_PRODUCT_LINKS = [
  { name: "Features", href: "/features" },
  { name: "Pricing", href: "/pricing" },
  { name: "Templates", href: "/dashboard/templates" },
  { name: "QR Generator", href: "/tools/qr-generator" },
  { name: "Dynamic QR", href: "/dashboard/dynamic-qr" },
] as const;

const FOOTER_TOOLS_LINKS = [
  { name: "All Free Tools", href: "/tools" },
  { name: "UPI QR Generator", href: "/tools/upi-qr-generator" },
  { name: "Menu QR Generator", href: "/tools/menu-qr-generator" },
  { name: "Google Review QR", href: "/tools/google-review-qr-generator" },
  { name: "Link-in-Bio QR", href: "/tools/link-in-bio-qr-generator" },
] as const;

const FOOTER_COMPANY_LINKS = [
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
  { name: "Help Centre", href: "/help" },
  { name: "Guides", href: "/guides" },
] as const;

const FOOTER_LEGAL_LINKS = [
  { name: "Privacy Policy", href: "/privacy" },
  { name: "Terms of Service", href: "/terms" },
  { name: "Cookie Policy", href: "/cookie-policy" },
  { name: "Refund Policy", href: "/refund-policy" },
  { name: "DMCA Policy", href: "/dmca" },
] as const;

export function MarketingFooter({ hideCta = false }: { hideCta?: boolean }) {
  return (
    <footer className="border-t border-[#E4DEFF] bg-[#F4F1FF] text-[#17142B]">
      <div className="container-app pb-8 pt-12 sm:pt-14">
        {/* Closing CTA: flat white card on the lavender footer ground.
            Hidden on pages that end with their own CTA. */}
        {!hideCta && (
          <div
            data-reveal
            className="rounded-xl border border-[#E4DEFF] bg-white px-6 py-8 shadow-[0_1px_2px_rgba(23,20,43,0.04)] sm:px-10"
          >
            <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold leading-tight tracking-tight text-[#17142B] sm:text-3xl">
                  Put your links and UPI on one page.
                </h2>
                <p className="mt-2.5 text-base leading-relaxed text-[#4B4763]">
                  Free to start. UPI tips go straight to your UPI ID, with 0% platform fee.
                </p>
              </div>
              <div className="flex flex-none flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={() => openAuthModal("sign-up")}
                  className="h-11 rounded-lg bg-[#5738F5] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4328D9]"
                >
                  <span className="inline-flex items-center gap-2">
                    Start free
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </span>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 rounded-lg border-[#E4DEFF] bg-white px-5 text-sm font-semibold text-[#4328D9] transition-colors hover:bg-[#EEEAFE] hover:text-[#4328D9]"
                >
                  <Link to="/pricing">See pricing</Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Complete footer columns: Brand, Product, Tools, Company, Legal. */}
        <div
          className={`${hideCta ? "" : "mt-12 "}grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-8 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]`}
        >
          {/* Brand & contact */}
          <div className="col-span-2 lg:col-span-1">
            <Logo size="md" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#4B4763]">
              Link-in-bio pages with UPI support and printable QR codes, made for India.
            </p>
            <div className="mt-5 space-y-1.5 text-sm text-[#4B4763]">
              <p className="font-semibold text-[#17142B]">Support</p>
              <a
                href="mailto:support@qrslice.com"
                className="inline-flex min-h-9 items-center font-medium text-[#4328D9] transition-colors hover:text-[#5738F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/40"
              >
                support@qrslice.com
              </a>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a
                href="https://www.instagram.com/qrslice1"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#E4DEFF] bg-white px-3.5 py-2 text-xs font-semibold text-[#17142B] transition-colors hover:border-[#5738F5] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/40 lg:min-h-9 lg:px-3 lg:py-1.5"
              >
                <Instagram className="h-3.5 w-3.5 text-[#5738F5]" aria-hidden="true" />
                Instagram
              </a>
              <a
                href="https://www.linkedin.com/company/qrslice"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#E4DEFF] bg-white px-3.5 py-2 text-xs font-semibold text-[#17142B] transition-colors hover:border-[#5738F5] hover:text-[#4328D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5738F5]/40 lg:min-h-9 lg:px-3 lg:py-1.5"
              >
                <Linkedin className="h-3.5 w-3.5 text-[#5738F5]" aria-hidden="true" />
                LinkedIn
              </a>
            </div>
          </div>

          {/* Product */}
          <nav aria-label="Product">
            <h3 className={FOOTER_HEADING_CLASS}>Product</h3>
            <ul className="mt-3">
              {FOOTER_PRODUCT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className={FOOTER_LINK_CLASS}>
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Tools */}
          <nav aria-label="Tools">
            <h3 className={FOOTER_HEADING_CLASS}>Tools</h3>
            <ul className="mt-3">
              {FOOTER_TOOLS_LINKS.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className={FOOTER_LINK_CLASS}>
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company */}
          <nav aria-label="Company">
            <h3 className={FOOTER_HEADING_CLASS}>Company</h3>
            <ul className="mt-3">
              {FOOTER_COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className={FOOTER_LINK_CLASS}>
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Legal */}
          <nav aria-label="Legal">
            <h3 className={FOOTER_HEADING_CLASS}>Legal</h3>
            <ul className="mt-3">
              {FOOTER_LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className={FOOTER_LINK_CLASS}>
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom bar: copyright and support link. */}
        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#E4DEFF] pt-6 text-center text-xs text-[#4B4763] sm:flex-row sm:text-left">
          <p className="font-semibold">
            {`© ${new Date().getFullYear()} QRslice. All rights reserved.`}
          </p>
          <p>
            Need help?{" "}
            <a
              href="mailto:support@qrslice.com"
              className="font-semibold text-[#4328D9] hover:underline"
            >
              support@qrslice.com
            </a>{" "}
            ·{" "}
            <Link to="/blog" className="font-semibold text-[#4328D9] hover:underline">
              Blog
            </Link>{" "}
            ·{" "}
            <Link to="/help" className="font-semibold text-[#4328D9] hover:underline">
              Help Centre
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
