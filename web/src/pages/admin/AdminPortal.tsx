import { useEffect, useState } from "react";
import { ArrowRight, ClipboardCheck, Store } from "lucide-react";
import { Link } from "react-router";
import { PortalShell } from "@/components/portals/PortalShell";
import { Button } from "@/components/ui/button";
import { apiRequest, useSession } from "@/features/auth/session";
import { adminNavigation } from "./admin-navigation";

export function AdminPortal() {
  const session = useSession();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    count?: number;
    error?: string;
  }>();
  const key = String(session?.user.id) + ":" + attempt;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<{ total: number }>(
      "admin/vendors?status=PENDING&page=1&limit=1",
      undefined,
      controller.signal,
    )
      .then((response) => {
        if (!Number.isSafeInteger(response.total) || response.total < 0)
          throw new Error("Vendor applications could not be read.");
        if (!controller.signal.aborted)
          setLoaded({ key, count: response.total });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({
            key,
            error:
              error instanceof Error
                ? error.message
                : "Vendor applications could not be read.",
          });
      });
    return () => controller.abort();
  }, [key]);

  return (
    <PortalShell
      section="Admin"
      title="Admin overview"
      subtitle="Start with the work that needs a marketplace decision."
      nav={adminNavigation}
    >
      <section className="max-w-2xl rounded-xl border bg-card p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-forest">
            <Store aria-hidden="true" className="size-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Action required
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold">
              Vendor applications
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Review each shop and its location before it can publish products.
            </p>
          </div>
        </div>
        <div className="mt-6 rounded-lg bg-secondary/40 p-4">
          {loaded?.key !== key ? (
            <p role="status" className="text-sm">
              Loading pending applications...
            </p>
          ) : loaded.error ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="alert" className="text-sm text-destructive">
                {loaded.error}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAttempt((value) => value + 1)}
              >
                Try again
              </Button>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium">
              <ClipboardCheck
                aria-hidden="true"
                className="size-4 text-forest"
              />
              {loaded.count} {loaded.count === 1 ? "shop needs" : "shops need"}{" "}
              review
            </p>
          )}
        </div>
        <Button asChild variant="marketplace" size="touch" className="mt-5">
          <Link to="/admin/vendors?status=PENDING">
            Open vendor applications <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </section>
    </PortalShell>
  );
}
