import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Link,
  Navigate,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router";
import {
  ArrowLeft,
  UserRound,
  Package,
  Heart,
  History,
  MapPin,
  Settings,
  LayoutDashboard,
  LogOut,
  ChevronRight,
  MessagesSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoutePending } from "@/components/shared/AppExperience";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  authRequest,
  signOut,
  updateSessionUser,
  useSession,
  type AuthUser,
} from "@/features/auth/session";
import { AddressBook } from "./AddressBook";
import { readDeliveryAddresses } from "@/features/shopper/addresses";
import { RecentFinds } from "./RecentFinds";
import { AccountOrders } from "./AccountOrders";
import {
  prepareProfilePhoto,
  uploadProfilePhoto,
} from "@/features/auth/profile-photo";
import { useWishlistCount } from "@/features/shopper/wishlist";
import WishlistPage from "./WishlistPage";
import ServiceRequestsPage from "./ServiceRequestsPage";
import { workspaceForRole } from "@/features/auth/workspace";

type Profile = AuthUser & {
  photoUrl?: string | null;
  phone: string | null;
  location: { id: number; path: string[] } | null;
};
type LocationOption = { id: number; name: string; path: string[] };
const fieldClass =
  "mt-1.5 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function ProfileForm({
  initial,
  locations,
  preview = false,
  onSaved,
}: {
  initial: Profile;
  locations: LocationOption[];
  preview?: boolean;
  onSaved: (profile: Profile) => void;
}) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [photoUrl, setPhotoUrl] = useState(initial.photoUrl ?? null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [locationId, setLocationId] = useState(
    initial.location ? String(initial.location.id) : "",
  );
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || preparingPhoto) return;
    if (!name.trim()) {
      setError("Enter your name.");
      return;
    }
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (preview) {
        onSaved({
          ...initial,
          name: name.trim(),
          phone: phone.trim(),
          photoUrl,
          location:
            locations.find((place) => String(place.id) === locationId) ?? null,
        });
        setMessage("Profile preview updated.");
        return;
      }
      let savedPhotoUrl = photoUrl;
      if (photoUrl?.startsWith("data:image/")) {
        const uploaded = await uploadProfilePhoto(photoUrl);
        savedPhotoUrl = uploaded.url;
        // Keep the successful upload if saving other profile fields needs a retry.
        setPhotoUrl(savedPhotoUrl);
      }
      const result = await authRequest<Profile>(
        "me",
        {
          name: name.trim(),
          phone: phone.trim(),
          photoUrl: savedPhotoUrl,
          ...(locationId ? { locationId: Number(locationId) } : {}),
        },
        undefined,
        "PATCH",
      );
      updateSessionUser(result);
      onSaved(result);
      setName(result.name);
      setPhone(result.phone ?? "");
      setPhotoUrl(result.photoUrl ?? null);
      setMessage("Profile saved.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Your profile could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="profile-title"
      className="rounded-xl border bg-card p-4 sm:p-6"
    >
      <h2
        id="profile-title"
        className="flex items-center gap-2 font-heading text-xl font-bold"
      >
        <UserRound aria-hidden="true" className="size-5" /> Your profile
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Set up your contact details and the neighbourhood you shop in.
      </p>
      <form onSubmit={save} className="mt-5 space-y-4">
        <fieldset
          disabled={pending || preparingPhoto}
          className="min-w-0 space-y-4"
        >
          <legend className="sr-only">Profile details</legend>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-primary">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Your profile photo"
                  className="size-full object-cover"
                />
              ) : (
                <UserRound aria-hidden="true" className="size-12" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <label
                htmlFor="profile-photo"
                className="block text-sm font-semibold"
              >
                Profile photo (optional)
              </label>
              <input
                id="profile-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-describedby="profile-photo-help"
                className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:font-semibold file:text-secondary-foreground"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  setPreparingPhoto(true);
                  setError("");
                  setMessage("");
                  try {
                    setPhotoUrl(await prepareProfilePhoto(file));
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : "Your photo could not be opened.",
                    );
                  } finally {
                    setPreparingPhoto(false);
                  }
                }}
              />
              <p
                id="profile-photo-help"
                className="text-xs text-muted-foreground"
              >
                JPG, PNG or WebP, up to 5 MB. Save your profile to keep changes.
              </p>
              {preparingPhoto && (
                <p role="status" className="text-xs text-muted-foreground">
                  Preparing your photo…
                </p>
              )}
              {photoUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPhotoUrl(null);
                    setMessage("");
                  }}
                >
                  Remove photo
                </Button>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="profile-name" className="text-sm font-semibold">
              Full name
            </label>
            <input
              id="profile-name"
              required
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="profile-email" className="text-sm font-semibold">
              Email address
            </label>
            <input
              id="profile-email"
              type="email"
              readOnly
              value={initial.email}
              className={fieldClass + " bg-muted text-muted-foreground"}
              aria-describedby="email-description"
            />
            <p
              id="email-description"
              className="mt-1 text-xs text-muted-foreground"
            >
              You use this email address to sign in.
            </p>
          </div>
          <div>
            <label htmlFor="profile-phone" className="text-sm font-semibold">
              Phone number (optional)
            </label>
            <input
              id="profile-phone"
              type="tel"
              autoComplete="tel"
              pattern="[+]?[0-9 ()-]{7,19}"
              maxLength={20}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label id="profile-area-label" className="text-sm font-semibold">
              Your neighbourhood
            </label>
            <Select
              value={locationId}
              onValueChange={setLocationId}
              disabled={!locations.length}
            >
              <SelectTrigger
                aria-labelledby="profile-area-label"
                className="mt-1.5 min-h-11 w-full bg-background"
              >
                <SelectValue placeholder="Choose your neighbourhood" />
              </SelectTrigger>
              <SelectContent position="popper">
                {locations.map((location) => (
                  <SelectItem key={location.id} value={String(location.id)}>
                    {location.path.join(" · ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-muted-foreground">
              {locations.length
                ? "Your browsing area helps you find local shops. Choose where an order goes from your saved delivery addresses."
                : "Neighbourhoods will be available once areas have been added to Chiro."}
            </p>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
        <Button type="submit" size="touch" disabled={pending || preparingPhoto}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </section>
  );
}

function AccountContent() {
  const [loaded, setLoaded] = useState<{
    profile: Profile;
    locations: LocationOption[];
  }>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      authRequest<Profile>("me", undefined, controller.signal),
      authRequest<LocationOption[]>("locations", undefined, controller.signal),
    ])
      .then(([profile, locations]) => {
        if (!controller.signal.aborted) {
          setLoaded({ profile, locations });
          updateSessionUser(profile);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Your account could not be loaded.",
          );
      });
    return () => controller.abort();
  }, [attempt]);

  return error ? (
    <div role="alert" className="rounded-xl bg-card p-5">
      <p>{error}</p>
      <Button
        type="button"
        variant="outline"
        size="touch"
        className="mt-3"
        onClick={() => {
          setError("");
          setAttempt((value) => value + 1);
        }}
      >
        Try again
      </Button>
    </div>
  ) : loaded ? (
    <AccountWorkspace
      profile={loaded.profile}
      locations={loaded.locations}
      onSaved={(profile) => setLoaded({ ...loaded, profile })}
    />
  ) : (
    <RoutePending />
  );
}

const previewProfile: Profile = {
  id: 0,
  name: "Chiro shopper",
  email: "shopper@example.com",
  role: "CONSUMER",
  phone: "",
  location: null,
};
const previewLocations: LocationOption[] = [
  { id: 1, name: "Milimani", path: ["Nakuru", "Milimani"] },
  { id: 2, name: "Nakuru CBD", path: ["Nakuru", "Nakuru CBD"] },
];

const accountSections = [
  { path: "overview", label: "Account overview", icon: LayoutDashboard },
  { path: "orders", label: "My orders", icon: Package },
  { path: "service-requests", label: "Service requests", icon: MessagesSquare },
  { path: "wishlist", label: "Wishlist", icon: Heart },
  { path: "recent", label: "Recently viewed", icon: History },
  { path: "addresses", label: "Address book", icon: MapPin },
  { path: "profile", label: "Profile & security", icon: Settings },
];

function AccountOverview({
  profile,
  base,
  preview,
}: {
  profile: Profile;
  base: string;
  preview: boolean;
}) {
  const addresses = readDeliveryAddresses(preview);
  const address = addresses.find((entry) => entry.isDefault) ?? addresses[0];
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-xl bg-secondary/60 p-5">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-card text-primary">
          {profile.photoUrl ? (
            <img
              src={profile.photoUrl}
              alt="Your profile photo"
              className="size-full object-cover"
            />
          ) : (
            <UserRound aria-hidden="true" className="size-10" />
          )}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">
            Your neighbourhood starts here
          </p>
          <h2 className="mt-1 font-heading text-2xl font-bold">
            Welcome, {profile.name.split(" ")[0]}
          </h2>
          <p className="mt-1 text-sm">
            Manage your shopping, profile and delivery details.
          </p>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="flex flex-col rounded-xl border p-5">
          <h2 className="font-heading text-lg font-bold">Account details</h2>
          <p className="mt-4 font-semibold">{profile.name}</p>
          <p className="break-all text-sm text-muted-foreground">
            {profile.email}
          </p>
          <p className="mt-2 text-sm">
            {profile.phone || "Add a phone number to help with deliveries."}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {profile.location?.path.join(" · ") ||
              "Choose your neighbourhood in your profile."}
          </p>
          <Button asChild variant="outline" className="mt-5 self-start">
            <Link to={base + "/profile"}>Edit profile</Link>
          </Button>
        </section>
        <section className="flex flex-col rounded-xl border p-5">
          <h2 className="font-heading text-lg font-bold">
            Default delivery address
          </h2>
          {address ? (
            <div className="mt-4 space-y-1 text-sm">
              <p className="font-semibold">
                {address.label} · {address.recipient}
              </p>
              <p className="whitespace-pre-line">{address.address}</p>
              <p className="text-muted-foreground">{address.phone}</p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Save a delivery address so it is ready the next time you check
              out.
            </p>
          )}
          <Button asChild variant="outline" className="mt-5 self-start">
            <Link to={base + "/addresses"}>
              {address ? "Manage addresses" : "Add an address"}
            </Link>
          </Button>
        </section>
      </div>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-secondary/40 p-5">
        <div>
          <h2 className="font-heading text-lg font-bold">
            Your shopping, in one place
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow your purchases and revisit previous orders.
          </p>
        </div>
        <Button asChild size="touch">
          <Link to={base + "/orders"}>
            <Package aria-hidden="true" /> View orders
          </Link>
        </Button>
      </section>
    </div>
  );
}

function AccountWorkspace({
  profile,
  locations,
  preview = false,
  onSaved,
}: {
  profile: Profile;
  locations: LocationOption[];
  preview?: boolean;
  onSaved: (profile: Profile) => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const wishlistCount = useWishlistCount();
  const workspace = preview ? null : workspaceForRole(profile.role);
  const WorkspaceIcon = workspace?.icon;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousPath = useRef(location.pathname);
  const base = preview ? "/account/preview" : "/account";
  const section =
    location.pathname.slice(base.length).split("/").filter(Boolean)[0] ?? "";
  const isMenu = section === "";
  const selected = accountSections.find(
    (item) => item.path === (section || "overview"),
  );
  useEffect(() => {
    if (
      previousPath.current !== location.pathname &&
      window.matchMedia("(max-width: 1023px)").matches
    ) {
      window.scrollTo({ top: 0, behavior: "instant" });
      headingRef.current?.focus({ preventScroll: true });
    }
    previousPath.current = location.pathname;
  }, [location.pathname]);
  if (!selected) return <Navigate to={base} replace />;
  const links = accountSections.map(({ path, label, icon: Icon }) => (
    <NavLink
      key={path}
      aria-label={
        path === "wishlist" && wishlistCount > 0
          ? `Wishlist, ${wishlistCount} saved ${wishlistCount === 1 ? "item" : "items"}`
          : undefined
      }
      to={base + "/" + path}
      aria-current={selected.path === path && !isMenu ? "page" : undefined}
      className={() =>
        "flex min-h-14 items-center gap-3 rounded-lg px-4 text-sm font-semibold transition-colors hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-ring lg:min-h-12 " +
        (selected.path === path && (!isMenu || path === "overview")
          ? "text-primary lg:bg-secondary"
          : "text-muted-foreground")
      }
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        {label}
        {path === "wishlist" && wishlistCount > 0 && (
          <span
            aria-hidden="true"
            className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs text-primary"
          >
            {wishlistCount}
          </span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 lg:hidden" />
    </NavLink>
  ));
  return (
    <div className="space-y-5">
      {preview && (
        <p className="rounded-lg bg-secondary px-4 py-3 text-sm">
          Design preview with sample profile and orders. No purchases are
          placed.
        </p>
      )}
      <div className="hidden flex-wrap items-center justify-between gap-2 lg:flex">
        <h1 className="font-heading text-3xl font-bold">My account</h1>
        <Button asChild variant="ghost" size="touch">
          <Link to="/products">
            <ArrowLeft aria-hidden="true" /> Back to shopping
          </Link>
        </Button>
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside
          className={
            (isMenu ? "" : "hidden lg:block ") +
            "min-w-0 overflow-hidden rounded-xl bg-card shadow-sm lg:sticky lg:top-20 lg:p-3"
          }
        >
          <div className="flex items-center gap-3 bg-primary p-5 text-primary-foreground lg:hidden">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-foreground/15">
              {profile.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt="Your profile photo"
                  className="size-full object-cover"
                />
              ) : (
                <UserRound aria-hidden="true" className="size-8" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                ref={isMenu ? headingRef : undefined}
                tabIndex={-1}
                className="font-heading text-xl font-bold outline-none"
              >
                Welcome, {profile.name.split(" ")[0]}
              </h2>
              <p className="mt-1 break-all text-sm">{profile.email}</p>
            </div>
          </div>
          <p className="bg-secondary/60 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:hidden">
            My Chiro account
          </p>
          <nav
            id="account-menu"
            aria-label="Account sections"
            className="divide-y p-2 lg:space-y-1 lg:divide-y-0 lg:p-0"
          >
            {links}
            {workspace && WorkspaceIcon && (
              <div className="mt-3 border-t pt-3">
                <p className="px-4 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Your workspace
                </p>
                <Link
                  to={workspace.to}
                  className="flex min-h-14 items-center gap-3 rounded-lg px-4 text-sm font-semibold text-primary transition-colors hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-ring lg:min-h-12"
                >
                  <WorkspaceIcon aria-hidden="true" className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1">{workspace.label}</span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </div>
            )}
            <div className="mt-3 border-t pt-3">
              <Button
                type="button"
                variant="ghost"
                size="touch"
                className="w-full justify-start px-4"
                onClick={() => {
                  if (preview) navigate("/sign-in");
                  else {
                    signOut();
                    navigate("/products", { replace: true });
                  }
                }}
              >
                <LogOut aria-hidden="true" />
                {preview ? "Go to sign in" : "Sign out"}
              </Button>
            </div>
          </nav>
        </aside>
        <section
          aria-labelledby="account-section-heading"
          className={
            (isMenu ? "hidden lg:block " : "") +
            "min-w-0 rounded-xl bg-card p-4 shadow-sm sm:p-6"
          }
        >
          <div className="mb-6 flex items-center gap-2 border-b pb-4">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
            >
              <Link to={base} aria-label="Back to account menu">
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
            <h2
              ref={!isMenu ? headingRef : undefined}
              tabIndex={-1}
              id="account-section-heading"
              className="font-heading text-2xl font-bold outline-none"
            >
              {selected.label}
            </h2>
          </div>
          {(section === "" || section === "overview") && (
            <AccountOverview profile={profile} base={base} preview={preview} />
          )}
          {section === "profile" && (
            <>
              <ProfileForm
                initial={profile}
                locations={locations}
                preview={preview}
                onSaved={onSaved}
              />
              <p className="mt-4 text-sm text-muted-foreground">
                Password changes are not yet available. Your email address is
                used for sign in.
              </p>
            </>
          )}
          {section === "addresses" && (
            <AddressBook name={profile.name} preview={preview} />
          )}
          {section === "recent" && <RecentFinds placement="page" />}
          {section === "orders" && <AccountOrders preview={preview} />}
          {section === "service-requests" && <ServiceRequestsPage embedded />}
          {section === "wishlist" && <WishlistPage />}
        </section>
      </div>
    </div>
  );
}

function AccountPreview() {
  const [profile, setProfile] = useState(previewProfile);
  return (
    <AccountWorkspace
      profile={profile}
      locations={previewLocations}
      preview
      onSaved={setProfile}
    />
  );
}

export default function AccountPage() {
  const session = useSession();
  const location = useLocation();
  if (
    import.meta.env.DEV &&
    /^\/account\/preview(?:\/|$)/.test(location.pathname)
  )
    return <AccountPreview />;
  return session ? (
    <AccountContent key={session.user.id} />
  ) : (
    <Navigate
      to={
        "/sign-in?returnTo=" +
        encodeURIComponent(location.pathname + location.search)
      }
      replace
    />
  );
}
