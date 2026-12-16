import {
  ChevronDown,
  Heart,
  History,
  LogOut,
  MapPin,
  MessagesSquare,
  Package,
  Settings,
  UserRound,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Link, useLocation } from "react-router";
import { safeReturnPath, signOut, useSession } from "@/features/auth/session";
import { useWishlistCount } from "@/features/shopper/wishlist";
import { Button } from "@/components/ui/button";
import { workspaceForRole } from "@/features/auth/workspace";
import { AccountAvatar } from "@/components/shared/AccountAvatar";

const accountLinks = [
  { to: "/account", label: "My account", icon: UserRound },
  { to: "/account/orders", label: "My orders", icon: Package },
  {
    to: "/account/service-requests",
    label: "Service requests",
    icon: MessagesSquare,
  },
  { to: "/account/wishlist", label: "Wishlist", icon: Heart },
  { to: "/account/recent", label: "Recently viewed", icon: History },
  { to: "/account/addresses", label: "Address book", icon: MapPin },
  { to: "/account/profile", label: "Profile & security", icon: Settings },
];
const itemClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-secondary data-highlighted:text-secondary-foreground";

export function AccountNavigation() {
  const session = useSession();
  const workspace = workspaceForRole(session?.user.role);
  const WorkspaceIcon = workspace?.icon;
  const count = useWishlistCount();
  const { pathname, search } = useLocation();
  const returnTo = encodeURIComponent(safeReturnPath(pathname + search));
  const serviceTab =
    pathname.startsWith("/services") || pathname === "/service-requests"
      ? "?tab=services"
      : "";
  return (
    <DropdownMenu.Root key={session?.user.id ?? "guest"}>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="touch"
          aria-label="Account menu"
          className="gap-1 px-2 text-inherit data-[state=open]:bg-secondary data-[state=open]:text-secondary-foreground"
        >
          {session ? (
            <AccountAvatar key={session.user.id} name={session.user.name} photoUrl={session.user.photoUrl} />
          ) : <UserRound aria-hidden="true" className="size-5" />}
          <span className="hidden max-w-36 truncate sm:inline">
            {session
              ? `Hi, ${session.user.name.trim().split(/\s+/)[0] || "there"}`
              : "Account"}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="hidden size-3.5 transition-transform motion-reduce:transition-none sm:block in-data-[state=open]:rotate-180"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 max-h-(--radix-dropdown-menu-content-available-height) w-64 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          <DropdownMenu.Label className="px-3 py-3 text-sm font-semibold">
            {session ? "Your Chiro account" : "Welcome to Chiro"}
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          {session ? (
            <>
              {accountLinks.map(({ to, label, icon: Icon }) => (
                <DropdownMenu.Item key={to} asChild>
                  <Link
                    to={to + (label === "Wishlist" ? serviceTab : "")}
                    className={itemClass}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span className="flex-1">{label}</span>
                    {label === "Wishlist" && count > 0 && (
                      <span
                        className="rounded-full bg-secondary px-2 text-xs"
                        aria-label={`${count} saved items`}
                      >
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </Link>
                </DropdownMenu.Item>
              ))}
              {workspace && WorkspaceIcon && (
                <>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Label className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                    Your workspace
                  </DropdownMenu.Label>
                  <DropdownMenu.Item asChild>
                    <Link to={workspace.to} className={itemClass}>
                      <WorkspaceIcon aria-hidden="true" className="size-4 shrink-0" />
                      {workspace.label}
                    </Link>
                  </DropdownMenu.Item>
                </>
              )}
              <DropdownMenu.Separator className="my-1 h-px bg-border" />
              <DropdownMenu.Item className={itemClass} onSelect={signOut}>
                <LogOut aria-hidden="true" className="size-4" />
                Sign out
              </DropdownMenu.Item>
            </>
          ) : (
            <>
              <DropdownMenu.Item asChild>
                <Link
                  to={"/sign-in?returnTo=" + returnTo}
                  className={itemClass}
                >
                  <UserRound aria-hidden="true" className="size-4" />
                  Sign in
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <Link
                  to={"/sign-up?returnTo=" + returnTo}
                  className={itemClass}
                >
                  Create account
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="my-1 h-px bg-border" />
              <DropdownMenu.Item asChild>
                <Link to={"/wishlist" + serviceTab} className={itemClass}>
                  <Heart aria-hidden="true" className="size-4 shrink-0" />
                  <span className="flex-1">Wishlist</span>
                  {count > 0 && (
                    <span
                      className="rounded-full bg-secondary px-2 text-xs"
                      aria-label={`${count} saved ${count === 1 ? "item" : "items"}`}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </Link>
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
