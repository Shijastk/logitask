import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Menu,
  Package,
  ShoppingCart,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Button, ThemeToggle, UserMenu } from "@/shared/ui";
import { GlobalSearch } from "@/widgets/global-search";
import { cn } from "@/shared/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

// Nav grouped into labelled sections so the rail reads as a structured map of
// the app rather than three links floating in whitespace.
const NAV: NavSection[] = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Commerce",
    items: [
      { to: "/products", label: "Products", icon: Package },
      { to: "/orders", label: "Orders", icon: ShoppingCart },
    ],
  },
];

// Flat title lookup driving the topbar heading. Keeps the bar from reading
// empty by always naming the screen the user is on.
const PAGE_TITLES: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p === "/", title: "Dashboard" },
  { match: (p) => p.startsWith("/products"), title: "Products" },
  { match: (p) => /^\/orders\/.+/.test(p), title: "Order details" },
  { match: (p) => p.startsWith("/orders"), title: "Orders" },
];

function pageTitle(pathname: string) {
  return PAGE_TITLES.find((entry) => entry.match(pathname))?.title ?? "Commerce OS";
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo.png"
        alt="Commerce OS"
        className="size-9 rounded-xl object-contain shadow-sm"
      />
      <span className="flex flex-col leading-none">
        <span className="text-sm font-semibold tracking-tight">Commerce OS</span>
        <span className="mt-0.5 text-[11px] text-muted-foreground">
          Storefront admin
        </span>
      </span>
    </div>
  );
}

/**
 * The sidebar's inner content — brand, grouped nav and a footer card. Used by
 * the fixed desktop rail; `onNavigate` lets a host close itself when a link is
 * tapped.
 */
function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-border px-5">
        <Brand />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto p-3">
        {NAV.map((section) => (
          <div key={section.label} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              {section.label}
            </p>
            {section.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      className={cn(
                        "size-4 transition-colors",
                        isActive
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-accent-foreground"
                      )}
                      strokeWidth={1.5}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="p-3">
        <div className="rounded-xl border border-border bg-gradient-to-br from-accent/60 to-accent/20 p-4">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Sparkles className="size-4" strokeWidth={1.5} />
          </span>
          <p className="mt-2.5 text-sm font-medium text-foreground">
            You're all set
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Manage your catalog and orders from one place.
          </p>
        </div>
      </div>
    </div>
  );
}

export function RootLayout() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the drawer whenever the route changes (e.g. tapping a nav link or
  // navigating programmatically), so it never lingers over the new page.
  // Also reset scroll to the top so each new page opens at its start instead of
  // inheriting the previous page's scroll position.
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-card md:block">
        <SidebarBody />
      </aside>

      {/* Mobile nav — full-width panel dropping down below the topbar */}
      {mobileOpen && (
        <div className="fixed inset-0 top-16 z-40 md:hidden">
          {/* Backdrop — tap to dismiss */}
          <button
            type="button"
            aria-label="Close navigation menu"
            className="absolute inset-0 bg-foreground/30 backdrop-blur-sm animate-in fade-in-0"
            onClick={() => setMobileOpen(false)}
          />

          {/* Dropdown panel */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-x-0 top-0 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-border bg-card shadow-xl animate-in fade-in-0 slide-in-from-top-2"
          >
            <nav className="space-y-6 p-3">
              {NAV.map((section) => (
                <div key={section.label} className="space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                    {section.label}
                  </p>
                  {section.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon
                            className={cn(
                              "size-4 transition-colors",
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-accent-foreground"
                            )}
                            strokeWidth={1.5}
                          />
                          {item.label}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-card/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/60 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <Menu />
          </Button>

          <h1 className="text-base font-semibold tracking-tight">
            {pageTitle(pathname)}
          </h1>

          <GlobalSearch className="ml-auto hidden max-w-xs flex-1 sm:block md:max-w-sm" />

          <div className="ml-auto flex items-center gap-1.5 sm:ml-0">
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
