import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id="lexforge-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--primary-glow)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="var(--background)" stroke="var(--border)" />
      <path d="M19 14v30h14" fill="none" stroke="url(#lexforge-mark)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M45 20H33m0 13h9M33 20v30" fill="none" stroke="var(--foreground)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity=".92" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-display text-lg font-semibold tracking-tight">
          LexForge <span className="text-gradient">AI</span>
        </span>
        <span className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Conflict Resolver</span>
      </span>
    </span>
  );
}
