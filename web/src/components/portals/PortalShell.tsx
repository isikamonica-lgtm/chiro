import { type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { DropdownMenu } from "radix-ui";
import { AccountAvatar } from "@/components/shared/AccountAvatar";
import { signOut, useSession } from "@/features/auth/session";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  CircleHelp,
  LogOut,
  Store,
  UserRound,
  LayoutDashboard,
  Package,
  MapPin,
  Shapes,
  Image,
  ChartNoAxesCombined,
  Bike,
  History,
  ClipboardList,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

type PortalNavItem = { to: string; label: string; end?: boolean };

const navigationIcons: Record<string, LucideIcon> = {
  vendors: Store,
  orders: ClipboardList,
  users: UsersRound,
  locations: MapPin,
  categories: Shapes,
  products: Package,
  media: Image,
  insights: ChartNoAxesCombined,
  tasks: Bike,
  history: History,
};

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
  const session = useSession();
  const navigate = useNavigate();
  const adminName = session?.user.name.trim() || section;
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

      <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-60">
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
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label="Workspace account menu"
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-[#f6f8f5]"
                >
                  <AccountAvatar
                    key={session?.user.id}
                    name={adminName}
                    photoUrl={session?.user.photoUrl}
                  />
                  <span className="hidden text-left sm:block">
                    <span className="block text-xs font-semibold">
                      {adminName}
                    </span>
                    <span className="block text-[10px] text-[#829087]">
                      {section} account
                    </span>
                  </span>
                  <ChevronDown className="size-3.5 text-[#829087]" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  collisionPadding={12}
                  className="z-50 w-64 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
                >
                  <DropdownMenu.Label className="px-3 py-2 text-sm font-semibold">
                    {adminName}
                  </DropdownMenu.Label>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Item asChild>
                    <Link
                      to="/"
                      className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm outline-none data-highlighted:bg-secondary"
                    >
                      <Store aria-hidden="true" className="size-4" /> Back to
                      marketplace
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      to="/account"
                      className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm outline-none data-highlighted:bg-secondary"
                    >
                      <UserRound aria-hidden="true" className="size-4" /> My
                      account
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Item
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm outline-none data-highlighted:bg-secondary"
                    onSelect={() => {
                      signOut();
                      navigate("/", { replace: true });
                    }}
                  >
                    <LogOut aria-hidden="true" className="size-4" /> Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>
        {nav.length > 0 && (
          <nav
            aria-label={`${section} mobile navigation`}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] lg:hidden"
          >
            <div className="mx-auto flex h-16 max-w-2xl items-center justify-around gap-1 px-2">
              {nav.map((item) => {
                const Icon =
                  navigationIcons[
                    item.to.split("/").filter(Boolean).at(-1) ?? ""
                  ] ?? LayoutDashboard;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    aria-label={item.label}
                    title={item.label}
                    className={({ isActive }) =>
                      "relative flex min-h-12 min-w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none " +
                      (isActive
                        ? "bg-secondary text-forest after:absolute after:bottom-1 after:h-1 after:w-1 after:rounded-full after:bg-forest"
                        : "text-muted-foreground hover:bg-secondary/50 hover:text-forest")
                    }
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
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
            {section === "Admin" ? (
              <span>Admin decisions are saved to Chiro.</span>
            ) : (
              <span className="flex items-center gap-1">
                <LogOut className="size-3" /> Demo workspace · Changes saved in
                this browser
              </span>
            )}
          </footer>
        </main>
      </div>
    </div>
  );
}
