import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, getSessionUserId } from "@/features/auth/session";
import {
  applicationPayload,
  readVendorApplication,
  type SellerLocation,
  type SellerProfile,
  type VendorApplication,
  type VendorApplicationDraft,
} from "@/features/shopper/vendor-application";

const fieldClass =
  "mt-1.5 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function VendorApplicationForm({
  profile,
  locations,
  onSubmitted,
  onCheckStatus,
  checking,
}: {
  profile: SellerProfile;
  locations: readonly SellerLocation[];
  onSubmitted: (application: VendorApplication) => void;
  onCheckStatus: () => void;
  checking: boolean;
}) {
  const [draft, setDraft] = useState<VendorApplicationDraft>(() => ({
    businessName: "",
    description: "",
    phone: profile.phone ?? "",
    locationId: locations.some(
      (location) => location.id === profile.location?.id,
    )
      ? String(profile.location!.id)
      : "",
    latitude: "",
    longitude: "",
  }));
  const [reviewing, setReviewing] = useState(false);
  const [pending, setPending] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const submission = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      submission.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (reviewing) heading.current?.focus();
  }, [reviewing]);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  function update(key: keyof VendorApplicationDraft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }
  function review(event: FormEvent) {
    event.preventDefault();
    try {
      applicationPayload(draft, locations);
      setReviewing(true);
      setError("");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Check the application details.",
      );
    }
  }
  function locate() {
    if (!navigator.geolocation) {
      setLocationMessage(
        "Location is unavailable in this browser. Enter your shop coordinates below.",
      );
      return;
    }
    setLocating(true);
    setLocationMessage("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!mounted.current) return;
        setDraft((current) => ({
          ...current,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setLocationMessage(
          "Coordinates captured. Confirm you are at your business and choose its matching neighbourhood.",
        );
        setLocating(false);
      },
      () => {
        if (mounted.current) {
          setLocationMessage(
            "Location could not be accessed. Enter your business coordinates manually instead.",
          );
          setLocating(false);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }
  async function submit() {
    if (pending || checking || submission.current) return;
    setError("");
    const controller = new AbortController();
    submission.current = controller;
    setPending(true);
    try {
      const payload = applicationPayload(draft, locations);
      const result = await apiRequest<unknown>(
        "vendors",
        payload,
        controller.signal,
      );
      if (!controller.signal.aborted && getSessionUserId() === profile.id)
        onSubmitted(readVendorApplication(result));
    } catch (error) {
      if (!controller.signal.aborted && mounted.current)
        setError(
          error instanceof Error
            ? error.message
            : "Your application could not be submitted. Check its status before trying again.",
        );
    } finally {
      submission.current = null;
      if (mounted.current) setPending(false);
    }
  }
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 sm:p-6">
      <h3
        ref={heading}
        tabIndex={-1}
        className="scroll-mt-28 font-heading text-xl font-bold outline-none"
      >
        {reviewing ? "Review your application" : "Tell us about your business"}
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Applying as {profile.name}. Your account email is {profile.email}.
      </p>
      {reviewing ? (
        <div className="mt-5 space-y-5">
          <dl className="space-y-4 text-sm">
            {[
              ["Business name", draft.businessName.trim()],
              ["What you offer", draft.description.trim() || "Not provided"],
              ["Business phone", draft.phone.trim().replace(/[\s()-]/g, "")],
              [
                "Neighbourhood",
                locations
                  .find((location) => String(location.id) === draft.locationId)
                  ?.path.join(" · ") ?? "",
              ],
              ["Shop coordinates", `${draft.latitude}, ${draft.longitude}`],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap font-medium wrap-anywhere">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="rounded-lg bg-secondary p-4 text-sm">
            Submitting sends this application to Chiro for review. It does not
            approve your business or publish any listings.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="touch"
              disabled={pending || checking}
              onClick={() => setReviewing(false)}
            >
              <ArrowLeft aria-hidden="true" /> Edit application
            </Button>
            <Button
              size="touch"
              disabled={pending || checking}
              onClick={submit}
            >
              {pending ? "Submitting application…" : "Submit application"}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={review} className="mt-5 space-y-5">
          <fieldset disabled={checking} className="min-w-0 space-y-5">
            <legend className="sr-only">Business application details</legend>
            <div>
              <label
                htmlFor="seller-business"
                className="text-sm font-semibold"
              >
                Business name
              </label>
              <input
                id="seller-business"
                required
                maxLength={100}
                autoComplete="organization"
                value={draft.businessName}
                onChange={(event) => update("businessName", event.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label
                htmlFor="seller-description"
                className="text-sm font-semibold"
              >
                What will your business offer? (optional)
              </label>
              <textarea
                id="seller-description"
                maxLength={500}
                rows={4}
                value={draft.description}
                onChange={(event) => update("description", event.target.value)}
                className={fieldClass}
                placeholder="Describe your goods or services and the community you serve."
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Up to 500 characters. Do not include passwords or payment
                details.
              </p>
            </div>
            <div>
              <label htmlFor="seller-phone" className="text-sm font-semibold">
                Business phone
              </label>
              <input
                id="seller-phone"
                required
                type="tel"
                autoComplete="tel"
                maxLength={24}
                value={draft.phone}
                onChange={(event) => update("phone", event.target.value)}
                className={fieldClass}
                placeholder="For example, +254 712 345 678"
              />
            </div>
            <div>
              <label id="seller-area-label" className="text-sm font-semibold">
                Business neighbourhood
              </label>
              <Select
                required
                value={draft.locationId}
                onValueChange={(value) => update("locationId", value)}
                disabled={!locations.length}
              >
                <SelectTrigger
                  aria-labelledby="seller-area-label"
                  className="mt-1.5 min-h-11 w-full"
                >
                  <SelectValue placeholder="Choose where your business operates" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={String(location.id)}>
                      {location.path.join(" · ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!locations.length && (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    No business areas are available yet. Check again before
                    applying.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="touch"
                    onClick={onCheckStatus}
                  >
                    Refresh business areas
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-3 rounded-lg border p-4">
              <p className="text-sm font-semibold">Your shop location</p>
              <p className="text-sm text-muted-foreground">
                Use GPS while at your business, or enter its coordinates
                manually. Choose the matching neighbourhood above.
              </p>
              <Button
                type="button"
                variant="outline"
                size="touch"
                disabled={locating}
                onClick={locate}
              >
                <LocateFixed aria-hidden="true" />
                {locating
                  ? "Finding your location…"
                  : "Use my current location"}
              </Button>
              <p role="status" className="text-sm text-muted-foreground">
                {locationMessage}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="seller-latitude"
                    className="text-sm font-semibold"
                  >
                    Latitude
                  </label>
                  <input
                    id="seller-latitude"
                    type="number"
                    required
                    min={-90}
                    max={90}
                    step="any"
                    value={draft.latitude}
                    onChange={(event) => update("latitude", event.target.value)}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="seller-longitude"
                    className="text-sm font-semibold"
                  >
                    Longitude
                  </label>
                  <input
                    id="seller-longitude"
                    type="number"
                    required
                    min={-180}
                    max={180}
                    step="any"
                    value={draft.longitude}
                    onChange={(event) =>
                      update("longitude", event.target.value)
                    }
                    className={fieldClass}
                  />
                </div>
              </div>
            </div>
            <Button
              type="submit"
              size="touch"
              disabled={!locations.length || locating}
            >
              Review application <ArrowRight aria-hidden="true" />
            </Button>
            <p className="text-xs text-muted-foreground">
              Unsubmitted entries remain only on this page. After submitting,
              return to Sell on Chiro to check your application status.
            </p>
          </fieldset>
        </form>
      )}
      <p
        ref={errorRef}
        tabIndex={-1}
        role="alert"
        className={
          error
            ? "mt-4 scroll-mt-28 rounded-lg bg-destructive/10 p-3 text-sm text-destructive outline-none"
            : "sr-only"
        }
      >
        {error}
      </p>
      {error && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="mt-3"
          disabled={checking || pending}
          onClick={onCheckStatus}
        >
          Check application status
        </Button>
      )}
    </section>
  );
}
