import { Link } from "@tanstack/react-router";
import {
  BookOpenText,
  FilePlus2,
  GitCompareArrows,
  History,
  Info,
  LayoutDashboard,
  Menu,
  Table2,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/new-analysis", label: "New Analysis", icon: FilePlus2 },
  { to: "/library", label: "Regulatory Library", icon: BookOpenText },
  { to: "/matrix", label: "Conflict Matrix", icon: Table2 },
  { to: "/amendments", label: "Amendment Simulator", icon: GitCompareArrows },
  { to: "/history", label: "Analysis History", icon: History },
  { to: "/about", label: "About Project", icon: Info },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: to === "/", includeSearch: false }}
          {...(onNavigate ? { onClick: onNavigate } : {})}
          className="group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground data-[status=active]:shadow-glow"
        >
          <Icon className="size-4 shrink-0 transition-transform group-hover:scale-110 group-data-[status=active]:text-primary-glow" />
          <span className="truncate">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-8 p-5">
      <Link to="/" {...(onNavigate ? { onClick: onNavigate } : {})} aria-label="LexForge AI home">
        <Logo />
      </Link>
      <NavLinks {...(onNavigate ? { onNavigate } : {})} />
      <div className="mt-auto rounded-xl border border-border bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">Compliance-engineering draft</p>
        <p className="mt-1">Output is not formal legal advice. Have qualified counsel review it before relying on it.</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen lg:pl-72">
      <aside className="glass-strong fixed inset-y-0 left-0 z-30 hidden w-72 border-y-0 border-l-0 lg:block print:hidden">
        <SidebarBody />
      </aside>

      <header className="glass-strong sticky top-0 z-30 flex items-center justify-between border-x-0 border-t-0 px-4 py-3 lg:hidden print:hidden">
        <Link to="/" aria-label="LexForge AI home">
          <Logo />
        </Link>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open menu" className="bg-transparent">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-border bg-sidebar p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Main navigation</SheetDescription>
            <SidebarBody onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
