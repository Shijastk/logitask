import { Construction } from "lucide-react";

// Stand-in for routes whose pages arrive in later build steps (products,
// orders). Keeps navigation coherent without faking functionality.
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Construction className="size-6" />
      </span>
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">
          This section is coming next.
        </p>
      </div>
    </div>
  );
}
