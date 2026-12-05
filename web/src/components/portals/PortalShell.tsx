import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { signOut } from "@/features/auth/session";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  CircleHelp,
  LogOut,
} from "lucide-react";

type PortalNavItem = { to: string; label: string; end?: boolean };

type PortalShellProps = {
  section: "Tasker" | "Vendor" | "Admin";
  title: string;
  subtitle: string;
  nav: PortalNavItem[];
  children: ReactNode;
};

export function PortalShell({
  section,
  title,
  subtitle,
  nav,
  children,
}: PortalShellProps) {
  return (
    <div className="min-h-dvh bg-[#f7f8f6] text-ink">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-[#e4e8e2] bg-white lg:flex">
        <div className="flex h-19 items-center border-b border-[#edf0eb] px-6">
          <img src="/chiro-logo.svg" alt="Chiro" className="h-10 w-auto" />
        </div>
        <div className="px-5 pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#829087]">
            Workspace
          </p>
          <p className="mt-1 text-sm font-semibold text-forest">
            {section} portal
          </p>
        </div>
        <nav
          className="mt-5 flex-1 space-y-1 px-3"
          aria-label={`${section} navigation`}
        >
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-[#eaf1e9] text-forest" : "text-[#647168] hover:bg-[#f5f7f4] hover:text-ink"}`
              }
            >
              {item.label}
              <ArrowUpRight className="ml-auto size-3.5 opacity-50" />
            </NavLink>
          ))}
        </nav>
        <div className="m-3 rounded-xl bg-[#f6f8f5] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CircleHelp className="size-4 text-[#647168]" /> Need help?
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#78847b]">
            Visit the Chiro support centre for assistance.
          </p>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-10 flex h-19 items-center justify-between border-b border-[#e7ebe5] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <img src="/chiro-logo.svg" alt="Chiro" className="h-8 w-auto" />
            <span className="text-xs font-semibold text-[#647168]">
              {section}
            </span>
          </div>
          <div className="hidden lg:block">
            <p className="text-xs text-[#829087]">Chiro / {section}</p>
            <p className="text-sm font-semibold">{title}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="rounded-full p-2 text-[#647168] hover:bg-[#f4f6f3]"
            >
              <Bell className="size-4.5" />
            </button>
            <div className="h-8 w-px bg-[#e7ebe5]" />
            <button
                type="button"
                onClick={signOut}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-[#f6f8f5]"
              >
              <span className="grid size-8 place-items-center rounded-full bg-[#e7efe5] text-xs font-bold text-forest">
                {section === "Tasker"
                  ? "JM"
                  : section === "Vendor"
                    ? "MG"
                    : "AD"}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-semibold">
                  {section === "Tasker"
                    ? "James Mwangi"
                    : section === "Vendor"
                      ? "Market Greens"
                      : "Chiro Admin"}
                </span>
                <span className="block text-[10px] text-[#829087]">
                  {section} account
                </span>
              </span>
              <ChevronDown className="size-3.5 text-[#829087]" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-360 px-5 py-7 sm:px-8 sm:py-9">
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#8a968d]">
              {section} workspace
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight sm:text-[28px]">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[#738077]">{subtitle}</p>
          </div>
          {children}
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-[#e6ebe4] pt-5 text-[11px] text-[#89948c]">
            <span>© {new Date().getFullYear()} Chiro Marketplace</span>
            <span className="flex items-center gap-1">
              <LogOut className="size-3" /> Demo workspace · Changes saved in
              this browser
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
