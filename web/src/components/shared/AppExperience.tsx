import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router";
import { LoaderCircle } from "lucide-react";

const PendingContext = createContext<() => () => void>(() => () => {});

function pageName(path: string) {
  if (path === "/") return "Home";
  if (path === "/products") return "Products";
  if (/^\/vendors\/[^/]+\/?$/.test(path)) return "Store";
  if (path.startsWith("/products/")) return "Product details";
  if (/^\/checkout\/\d+\/?$/.test(path)) return "Order confirmation";
  if (/^\/services\/[^/]+\/book\/?$/.test(path)) return "Request a quote";
  if (path === "/services") return "Services";
  if (path.startsWith("/services/")) return "Service details";
  if (path.startsWith("/account")) {
    const section = path
      .replace(/^\/account(?:\/preview)?\/?/, "")
      .split("/")[0];
    const names: Record<string, string> = {
      orders: "My orders",
      "service-requests": "Service requests",
      wishlist: "Wishlist",
      recent: "Recently viewed",
      addresses: "Address book",
      profile: "Profile & security",
      overview: "Account overview",
    };
    return names[section] ?? "My account";
  }
  const names: Record<string, string> = {
    "/sign-in": "Sign in",
    "/sign-up": "Create account",
    "/cart": "Cart",
    "/checkout": "Checkout",
    "/wishlist": "Wishlist",
    "/service-requests": "Service requests",
    "/recent": "Recently viewed",
    "/errands": "Hire a tasker",
    "/sell": "Sell on Chiro",
    "/help": "Help & support",
  };
  if (names[path]) return names[path];
  if (path.startsWith("/vendor")) return "Vendor workspace";
  if (path.startsWith("/admin")) return "Admin workspace";
  if (/^\/(tasker|rider)(\/|$)/.test(path)) return "Tasker workspace";
  return "Page not found";
}

// Module and data loaders each hold a token; one finishing cannot hide another.
export function RoutePending() {
  const registerPending = useContext(PendingContext);
  useLayoutEffect(registerPending, [registerPending]);
  return null;
}

function Intro({
  ready,
  onComplete,
}: {
  ready: boolean;
  onComplete: () => void;
}) {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [finished, setFinished] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const fading = ready && (finished || reduced);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (reduced) return;
    // Autoplay denial, network stalls and media errors must not trap the user.
    const timeout = window.setTimeout(() => setFinished(true), 12000);
    video.current?.play()?.catch(() => setFinished(true));
    return () => window.clearTimeout(timeout);
  }, [reduced]);
  useEffect(() => {
    if (!fading) return;
    const timeout = window.setTimeout(onComplete, reduced ? 0 : 320);
    return () => window.clearTimeout(timeout);
  }, [fading, reduced, onComplete]);
  return (
    <div
      data-testid="site-intro"
      role="status"
      aria-label="Loading Chiro"
      className={`fixed inset-0 z-100 grid place-items-center bg-background px-6 transition-opacity duration-300 motion-reduce:transition-none ${fading ? "opacity-0" : "opacity-100"}`}
    >
      <div className="w-full max-w-md text-center">
        {reduced ? (
          <img src="/chiro-logo.svg" alt="" className="mx-auto w-48" />
        ) : (
          <video
            ref={video}
            src="/chiro-logo-animation.mp4"
            poster="/chiro-intro-poster.webp"
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setFinished(true)}
            onError={() => setFinished(true)}
            aria-hidden="true"
            className="aspect-video w-full rounded-xl object-contain"
          />
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          Your neighbourhood is here.
        </p>
      </div>
    </div>
  );
}

export function AppExperience({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation();
  const [booting, setBooting] = useState(true);
  const [navigation, setNavigation] = useState({
    path: pathname,
    loading: true,
  });
  if (navigation.path !== pathname)
    setNavigation({ path: pathname, loading: true });
  const navigating = navigation.path !== pathname || navigation.loading;
  const pendingSources = useRef(new Set<symbol>());
  const [pendingCount, setPendingCount] = useState(0);
  const registerPending = useCallback(() => {
    const token = Symbol("page load");
    pendingSources.current.add(token);
    setPendingCount(pendingSources.current.size);
    return () => {
      if (pendingSources.current.delete(token))
        setPendingCount(pendingSources.current.size);
    };
  }, []);
  const pending = pendingCount > 0;
  const name = pageName(pathname);
  const loading = booting || navigating || pending;
  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = previous;
    };
  }, []);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const timer = window.setTimeout(
      () => setNavigation({ path: pathname, loading: false }),
      220,
    );
    return () => window.clearTimeout(timer);
  }, [pathname]);
  useEffect(() => {
    document.title = `${name} | Chiro`;
  }, [name]);
  useEffect(() => {
    if (pending || booting || !hash) return;
    const frame = requestAnimationFrame(() => {
      try {
        document
          .getElementById(decodeURIComponent(hash.slice(1)))
          ?.scrollIntoView({ block: "start", behavior: "instant" });
      } catch {
        /* Ignore malformed fragment identifiers. */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, pending, booting]);
  return (
    <PendingContext.Provider value={registerPending}>
      <div
        inert={loading}
        aria-busy={loading}
        className={`transition-opacity duration-200 motion-reduce:transition-none ${loading ? "opacity-0" : "opacity-100"}`}
      >
        {children}
      </div>
      {booting ? (
        <Intro
          ready={!pending && !navigating}
          onComplete={() => setBooting(false)}
        />
      ) : (
        (navigating || pending) && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-100 flex flex-col items-center justify-center gap-4 bg-background px-6 text-center"
          >
            <LoaderCircle
              aria-hidden="true"
              className="size-9 animate-spin text-primary motion-reduce:animate-none"
            />
            <p className="font-heading text-lg font-semibold">
              Loading {name}…
            </p>
          </div>
        )
      )}
    </PendingContext.Provider>
  );
}
