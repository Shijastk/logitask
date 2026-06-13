import { useEffect, useRef, useState } from "react";
import { LogOut, Settings, User } from "lucide-react";
import { useTheme } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";

interface UserMenuProps {
  /** Display name shown in the menu header. */
  name?: string;
  /** Email shown under the name. */
  email?: string;
}

/** Two-letter initials from a display name, e.g. "Sunith" → "SU". */
function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "?";
  const last = parts[parts.length - 1] ?? first;
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  return ((first[0] ?? "") + (last[0] ?? "")).toUpperCase();
}

/**
 * Avatar trigger with a dropdown holding the signed-in identity, a theme
 * toggle, and account actions. Closes on outside-click or Escape, matching the
 * popover behaviour used elsewhere in the app. Sign-out is a placeholder until
 * auth lands.
 */
export function UserMenu({
  name = "user",
  email = "user@example.com",
}: UserMenuProps) {
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        onClick={() => setOpen((v) => !v)}
        className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {initialsOf(name)}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg"
        >
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {initialsOf(name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">
                {name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {email}
              </span>
            </span>
          </div>

          <div className="my-1 h-px bg-border" />

          <MenuItem icon={User} label="Profile" />
          <MenuItem icon={Settings} label="Settings" />

          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={theme === "dark"}
            onClick={toggleTheme}
            className={menuItemClass}
          >
            <span className="flex items-center gap-2.5">
              <Settings className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              Theme
            </span>
            <span className="text-xs text-muted-foreground">
              {theme === "dark" ? "Dark" : "Light"}
            </span>
          </button>

          <div className="my-1 h-px bg-border" />

          <MenuItem icon={LogOut} label="Sign out" destructive />
        </div>
      ) : null}
    </div>
  );
}

const menuItemClass =
  "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none";

function MenuItem({
  icon: Icon,
  label,
  destructive,
}: {
  icon: typeof User;
  label: string;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(menuItemClass, destructive && "text-destructive hover:bg-destructive/10")}
    >
      <span className="flex items-center gap-2.5">
        <Icon
          className={cn("size-4", destructive ? "text-destructive" : "text-muted-foreground")}
          strokeWidth={1.5}
          aria-hidden="true"
        />
        {label}
      </span>
    </button>
  );
}
