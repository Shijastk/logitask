import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/shared/lib/utils";

/**
 * Custom listbox dropdown that replaces the native `<select>`. Unlike the
 * native element it gives us fully themeable options, a popover surface that
 * matches the rest of the app's menus, and per-option icons/disabled states —
 * while keeping native-grade keyboard and screen-reader behaviour.
 *
 * Accessibility follows the ARIA combobox + listbox pattern: focus stays on the
 * trigger and the active option is tracked with `aria-activedescendant`.
 * Supported keys: Enter/Space (open / select), ArrowUp/Down, Home/End, Escape
 * (close), plus type-ahead. Closes on outside-click or Escape, matching the
 * popover behaviour used elsewhere in the app.
 */

export type SelectValue = string | number;

export interface SelectOption {
  value: SelectValue;
  label: React.ReactNode;
  /** Text used for the trigger label and type-ahead when `label` is a node. */
  searchLabel?: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value?: SelectValue;
  onValueChange?: (value: SelectValue) => void;
  /** Shown on the trigger when no option matches `value`. */
  placeholder?: string;
  disabled?: boolean;
  /** Classes for the trigger button (width, height, text size, etc.). */
  className?: string;
  /** Classes for the popover surface. */
  contentClassName?: string;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

/** Best-effort plain-text for a label, used for the trigger and type-ahead. */
function labelText(option: SelectOption): string {
  if (option.searchLabel) return option.searchLabel;
  if (typeof option.label === "string") return option.label;
  if (typeof option.label === "number") return String(option.label);
  return String(option.value);
}

const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      options,
      value,
      onValueChange,
      placeholder = "Select…",
      disabled,
      className,
      contentClassName,
      id,
      "aria-invalid": ariaInvalid,
      ...aria
    },
    ref
  ) => {
    const [open, setOpen] = React.useState(false);
    const [activeIndex, setActiveIndex] = React.useState(-1);

    const containerRef = React.useRef<HTMLDivElement>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const listRef = React.useRef<HTMLDivElement>(null);
    const optionRefs = React.useRef<Array<HTMLDivElement | null>>([]);
    const typeahead = React.useRef<{ query: string; at: number }>({
      query: "",
      at: 0,
    });

    React.useImperativeHandle(ref, () => triggerRef.current as HTMLButtonElement);

    const baseId = React.useId();
    const listboxId = `${baseId}-listbox`;
    const optionId = (index: number) => `${baseId}-option-${index}`;

    const selectedIndex = options.findIndex((o) => o.value === value);
    const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

    const firstEnabled = React.useCallback(
      (from: number, dir: 1 | -1) => {
        const count = options.length;
        for (let step = 0; step < count; step++) {
          const i = (from + dir * step + count) % count;
          if (!options[i]?.disabled) return i;
        }
        return -1;
      },
      [options]
    );

    function openMenu(active = selectedIndex) {
      if (disabled) return;
      const start = active >= 0 && !options[active]?.disabled ? active : firstEnabled(0, 1);
      setActiveIndex(start);
      setOpen(true);
    }

    function closeMenu(focusTrigger = true) {
      setOpen(false);
      setActiveIndex(-1);
      if (focusTrigger) triggerRef.current?.focus();
    }

    function commit(index: number) {
      const option = options[index];
      if (!option || option.disabled) return;
      onValueChange?.(option.value);
      closeMenu();
    }

    // Close on outside-click or Escape, mirroring the app's other popovers.
    React.useEffect(() => {
      if (!open) return;
      function onPointerDown(event: PointerEvent) {
        if (!containerRef.current?.contains(event.target as Node)) {
          setOpen(false);
          setActiveIndex(-1);
        }
      }
      document.addEventListener("pointerdown", onPointerDown);
      return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    // Keep the active option scrolled into view.
    React.useEffect(() => {
      if (!open || activeIndex < 0) return;
      optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
    }, [open, activeIndex]);

    function moveActive(dir: 1 | -1) {
      setActiveIndex((current) => {
        const from = current < 0 ? (dir === 1 ? -1 : 0) : current + dir;
        return firstEnabled(from, dir);
      });
    }

    function onTypeahead(key: string) {
      const now = performance.now();
      const t = typeahead.current;
      t.query = now - t.at > 600 ? key : t.query + key;
      t.at = now;
      const q = t.query.toLowerCase();
      const start = activeIndex >= 0 ? activeIndex : 0;
      for (let step = 1; step <= options.length; step++) {
        const i = (start + step) % options.length;
        const option = options[i];
        if (option && !option.disabled && labelText(option).toLowerCase().startsWith(q)) {
          setActiveIndex(i);
          break;
        }
      }
    }

    function onKeyDown(event: React.KeyboardEvent) {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          if (open) moveActive(1);
          else openMenu();
          break;
        case "ArrowUp":
          event.preventDefault();
          if (open) moveActive(-1);
          else openMenu();
          break;
        case "Home":
          if (open) {
            event.preventDefault();
            setActiveIndex(firstEnabled(0, 1));
          }
          break;
        case "End":
          if (open) {
            event.preventDefault();
            setActiveIndex(firstEnabled(options.length - 1, -1));
          }
          break;
        case "Enter":
          event.preventDefault();
          if (open) commit(activeIndex);
          else openMenu();
          break;
        case " ":
          // Let type-ahead handle space mid-query; otherwise toggle.
          if (!open) {
            event.preventDefault();
            openMenu();
          }
          break;
        case "Escape":
          if (open) {
            event.preventDefault();
            closeMenu();
          }
          break;
        case "Tab":
          if (open) closeMenu(false);
          break;
        default:
          if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
            if (!open) openMenu();
            onTypeahead(event.key);
          }
      }
    }

    return (
      <div ref={containerRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          id={id}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-invalid={ariaInvalid}
          aria-label={aria["aria-label"]}
          aria-labelledby={aria["aria-labelledby"]}
          disabled={disabled}
          onClick={() => (open ? closeMenu() : openMenu())}
          onKeyDown={onKeyDown}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background pl-3 pr-3 text-sm shadow-xs transition-colors",
            "hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger",
            className
          )}
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>

        {open ? (
          <div
            ref={listRef}
            role="listbox"
            id={listboxId}
            aria-label={aria["aria-label"]}
            aria-labelledby={aria["aria-labelledby"]}
            className={cn(
              "absolute left-0 z-30 mt-1.5 max-h-72 min-w-full overflow-auto rounded-xl border border-border bg-popover p-1 shadow-lg",
              "animate-in fade-in-0 zoom-in-95",
              contentClassName
            )}
          >
            {options.length === 0 ? (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">No options</div>
            ) : (
              options.map((option, index) => {
                const isSelected = index === selectedIndex;
                const isActive = index === activeIndex;
                return (
                  <div
                    key={`${option.value}`}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onClick={() => commit(index)}
                    onPointerMove={() => {
                      if (!option.disabled && index !== activeIndex) setActiveIndex(index);
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-foreground",
                      isActive && "bg-accent text-accent-foreground",
                      option.disabled && "pointer-events-none opacity-50"
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected ? (
                      <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        ) : null}
      </div>
    );
  }
);
Select.displayName = "Select";

export { Select };
