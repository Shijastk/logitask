import { Toaster } from "@/shared/ui";
import { ThemeProvider } from "@/shared/lib/theme";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { QueryProvider } from "./QueryProvider";

// Composition root for cross-cutting providers. Order matters: the error
// boundary wraps everything, theme sets the color scheme, query exposes the
// cache to the tree below. The toast viewport sits alongside the app so
// feedback survives route changes and renders above every other layer.
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <QueryProvider>
          {children}
          <Toaster />
        </QueryProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}

export { QueryProvider } from "./QueryProvider";
export { AppErrorBoundary } from "./AppErrorBoundary";
// Re-exported so consumers can reach the theme provider through the app layer,
// per the project structure, while its implementation lives in `shared`.
export { ThemeProvider } from "@/shared/lib/theme";
