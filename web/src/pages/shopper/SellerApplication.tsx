import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { BadgeCheck, Clock3, RefreshCw, Store, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  apiRequest,
  authRequest,
  getSessionUserId,
  updateSessionUser,
  useSession,
} from "@/features/auth/session";
import {
  readVendorApplication,
  type SellerLocation,
  type SellerProfile,
  type VendorApplication,
} from "@/features/shopper/vendor-application";
import { VendorApplicationForm } from "./VendorApplicationForm";

const returnTo = encodeURIComponent("/sell#seller-application");

export function SellerApplication() {
  const session = useSession();
  if (!session)
    return (
      <div className="rounded-xl border bg-card p-5 sm:p-6">
        <Store aria-hidden="true" className="size-8 text-primary" />
        <h3 className="mt-4 font-heading text-xl font-bold">
          Start with your Chiro account
        </h3>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Sign in or create an account to apply. We will keep your application
          attached to that account so you can return here to check its status.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild size="touch">
            <Link to={"/sign-in?returnTo=" + returnTo}>Sign in to apply</Link>
          </Button>
          <Button asChild variant="outline" size="touch">
            <Link to={"/sign-up?returnTo=" + returnTo}>Create account</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <ApplicationWorkspace key={session.user.id} userId={session.user.id} />
  );
}

type Loaded = {
  profile: SellerProfile;
  locations: SellerLocation[];
  application: VendorApplication | null;
};

function ApplicationWorkspace({ userId }: { userId: number }) {
  const [loaded, setLoaded] = useState<Loaded>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const statusHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [profileResult, locationResult] = await Promise.allSettled([
          authRequest<SellerProfile>("me", undefined, controller.signal),
          authRequest<SellerLocation[]>(
            "locations",
            undefined,
            controller.signal,
          ),
        ]);
        if (profileResult.status === "rejected") throw profileResult.reason;
        const profile = profileResult.value;
        if (profile.id !== userId)
          throw new Error(
            "Your account could not be verified. Sign in again before applying.",
          );
        const locations =
          locationResult.status === "fulfilled" ? locationResult.value : [];
        if (!Array.isArray(locations))
          throw new Error("Business locations could not be loaded. Try again.");
        const application =
          profile.vendor || profile.role === "VENDOR"
            ? readVendorApplication(
                await apiRequest<unknown>(
                  "vendors/me",
                  undefined,
                  controller.signal,
                ),
              )
            : null;
        if (!application && locationResult.status === "rejected")
          throw locationResult.reason;
        if (controller.signal.aborted || getSessionUserId() !== userId) return;
        setLoaded({ profile, locations, application });
        setLoading(false);
        setError("");
        updateSessionUser(profile);
      } catch (error) {
        if (!controller.signal.aborted && getSessionUserId() === userId) {
          setError(
            error instanceof Error
              ? error.message
              : "Your application could not be loaded.",
          );
          setLoading(false);
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, userId]);
  useEffect(() => {
    if (submitted) statusHeading.current?.focus();
  }, [submitted]);
  function refresh() {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }
  function received(application: VendorApplication) {
    setLoaded((current) => (current ? { ...current, application } : current));
    setSubmitted(true);
    // The application transaction changes the role. Refresh its server value without hiding the receipt if this refresh fails.
    void authRequest<SellerProfile>("me")
      .then((profile) => {
        if (getSessionUserId() === userId && profile.id === userId)
          updateSessionUser(profile);
      })
      .catch(() => {});
  }
  const application = loaded?.application;
  const canApply =
    loaded && ["CONSUMER", "VENDOR"].includes(loaded.profile.role);
  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-destructive/30 bg-card p-5"
        >
          <p className="text-sm text-destructive">{error}</p>
          <Button
            variant="outline"
            size="touch"
            onClick={refresh}
            disabled={loading}
          >
            Try again
          </Button>
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Checking your account and application…
        </p>
      )}
      {application ? (
        <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
          {application.status === "APPROVED" ? (
            <BadgeCheck aria-hidden="true" className="size-9 text-primary" />
          ) : application.status === "REJECTED" ? (
            <XCircle aria-hidden="true" className="size-9 text-destructive" />
          ) : (
            <Clock3 aria-hidden="true" className="size-9 text-primary" />
          )}
          <div>
            <h3
              ref={statusHeading}
              tabIndex={-1}
              className="scroll-mt-28 font-heading text-2xl font-bold outline-none"
            >
              {application.status === "APPROVED"
                ? "Your business is approved"
                : application.status === "REJECTED"
                  ? "Your application was not approved"
                  : "Your application is awaiting review"}
            </h3>
            {submitted && (
              <p role="status" className="mt-2 text-sm text-primary">
                Application received by Chiro.
              </p>
            )}
            <p className="mt-2 font-semibold wrap-anywhere">
              {application.businessName}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Application #{application.id} ·{" "}
              {application.status === "PENDING"
                ? "Pending"
                : application.status === "APPROVED"
                  ? "Approved"
                  : "Rejected"}
            </p>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {application.status === "APPROVED"
              ? "You can continue to your seller workspace to manage your business and its product listings."
              : application.status === "PENDING"
                ? "An administrator needs to review your business before you can publish. You do not need to submit another application. Return to Sell on Chiro while signed in to check for an update."
                : "Read the review note below. Editing or resubmitting an application is not available here yet; another submission will not replace this application."}
          </p>
          {application.status === "REJECTED" && (
            <div className="rounded-lg bg-secondary p-4">
              <p className="text-sm font-semibold">Review note</p>
              <p className="mt-2 whitespace-pre-wrap text-sm wrap-anywhere">
                {application.reviewNote || "No review note was provided."}
              </p>
            </div>
          )}
          <dl className="grid gap-4 border-t pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Business phone</dt>
              <dd className="mt-1 font-medium">{application.phone}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Business area</dt>
              <dd className="mt-1 font-medium">
                {loaded?.locations
                  .find((location) => location.id === application.locationId)
                  ?.path.join(" · ") || "Saved with your application"}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-3">
            {application.status === "APPROVED" && (
              <Button asChild size="touch">
                <Link to="/vendor">Open seller workspace</Link>
              </Button>
            )}
            <Button
              variant="outline"
              size="touch"
              disabled={loading}
              onClick={refresh}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Check for updates
            </Button>
          </div>
        </section>
      ) : loaded && canApply ? (
        <VendorApplicationForm
          profile={loaded.profile}
          locations={loaded.locations}
          onSubmitted={received}
          onCheckStatus={refresh}
          checking={loading}
        />
      ) : (
        loaded && (
          <p className="rounded-xl border bg-card p-5 text-sm">
            Seller applications are available to customer and vendor accounts.
            This account's role does not use this application flow.
          </p>
        )
      )}
    </div>
  );
}
