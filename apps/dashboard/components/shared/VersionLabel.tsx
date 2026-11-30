import { cn } from "@/lib/utils";

/** A quiet "v1.9" (Story 33.3). The version is inlined at build time from the root package.json (next.config.ts); when the
 * variable is empty nothing is rendered. Plain text: not a link, not a button. */
export function VersionLabel({ className }: { className?: string }) {
  const version = process.env.NEXT_PUBLIC_APP_VERSION;
  if (!version) return null;
  return <p className={cn("text-xs text-muted-foreground", className)}>{`v${version}`}</p>;
}
