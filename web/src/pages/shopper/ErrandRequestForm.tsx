import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "@/features/auth/session";
import { readDeliveryAddresses } from "@/features/shopper/addresses";
import {
  bookingTimeWindows,
  formatBookingDate,
  kenyaNow,
} from "@/features/shopper/bookings";
import {
  findErrandType,
  validateErrandRequest,
  type ErrandRequest,
} from "@/features/shopper/errands";

const fieldClass =
  "mt-1.5 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function ErrandRequestForm({ typeId }: { typeId: string }) {
  const session = useSession();
  return (
    <RequestFields
      key={session?.user.id ?? "guest"}
      typeId={typeId}
      name={session?.user.name ?? ""}
    />
  );
}

function RequestFields({ typeId, name }: { typeId: string; name: string }) {
  const type = findErrandType(typeId);
  const [request, setRequest] = useState<ErrandRequest>(() => {
    const addresses = readDeliveryAddresses();
    const address = addresses.find((entry) => entry.isDefault) ?? addresses[0];
    return {
      type: typeId,
      description: "",
      pickup: "",
      destination: address?.address ?? "",
      timing: "flexible",
      date: "",
      timeWindow: "",
      budget: "",
      contactName: address?.recipient ?? name,
      phone: address?.phone ?? "",
    };
  });
  const [reviewedType, setReviewedType] = useState<string | null>(null);
  const reviewing = reviewedType === typeId;
  const [error, setError] = useState("");
  const [clock] = useState(kenyaNow);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (reviewing) reviewHeading.current?.focus();
  }, [reviewing]);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  function update(key: keyof ErrandRequest, value: string) {
    setRequest((current) => ({ ...current, [key]: value }));
    setReviewedType(null);
    setError("");
  }
  function review(event: FormEvent) {
    event.preventDefault();
    const clean = {
      ...request,
      type: typeId,
      description: request.description.trim(),
      pickup: request.pickup.trim(),
      destination: request.destination.trim(),
      contactName: request.contactName.trim(),
      phone: request.phone.trim(),
      budget: request.budget.trim(),
    };
    const validation = validateErrandRequest(clean);
    if (validation) {
      setError(validation);
      return;
    }
    setRequest(clean);
    setReviewedType(typeId);
    setError("");
  }
  if (!type) return <p>Choose an errand above to start.</p>;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <section className="min-w-0 rounded-xl border bg-card p-4 sm:p-6">
        <h3
          ref={reviewHeading}
          tabIndex={-1}
          className="scroll-mt-28 font-heading text-xl font-bold outline-none"
        >
          {reviewing ? "Review your errand" : type.title}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {reviewing
            ? "Check the work and locations before requesting a tasker. Nothing has been sent."
            : "Tell us what needs doing. A clear description helps a tasker understand the work."}
        </p>
        {reviewing ? (
          <div className="mt-5 space-y-5">
            <dl className="space-y-4 text-sm">
              {[
                ["Errand", type.title],
                ["What you need", request.description],
                ["Collection location", request.pickup || "To be agreed"],
                [
                  type.id === "other" ? "Task location" : "Destination",
                  request.destination,
                ],
                [
                  "Preferred timing (EAT)",
                  request.timing === "flexible"
                    ? "Flexible — agree with the tasker"
                    : `${formatBookingDate(request.date)} · ${bookingTimeWindows.find((window) => window.value === request.timeWindow)?.label}`,
                ],
                [
                  "Tasker fee budget",
                  request.budget
                    ? `KSh ${Number(request.budget).toLocaleString("en-KE", { maximumFractionDigits: 2 })} (guidance only)`
                    : "Ask for a quote",
                ],
                ["Contact", `${request.contactName} · ${request.phone}`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="mt-1 whitespace-pre-wrap font-medium wrap-anywhere">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="rounded-lg bg-secondary p-3 text-sm">
              Request preview only. Live errand requests and tasker assignment
              are not connected yet. No tasker has been contacted and no payment
              is due.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="touch"
                variant="outline"
                onClick={() => setReviewedType(null)}
              >
                <ArrowLeft aria-hidden="true" /> Edit request
              </Button>
              <Button
                size="touch"
                disabled
                aria-describedby="errand-send-status"
              >
                Request a tasker
              </Button>
            </div>
            <p
              id="errand-send-status"
              className="text-xs text-muted-foreground"
            >
              Submitting will be available when the errand request API is
              connected. This preview is kept only while you stay on this page.
            </p>
          </div>
        ) : (
          <form onSubmit={review} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="errand-description"
                className="text-sm font-semibold"
              >
                What do you need done?
              </label>
              <textarea
                id="errand-description"
                required
                minLength={20}
                maxLength={2000}
                rows={4}
                value={request.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder={type.example}
                className={fieldClass + " resize-y"}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Include quantities, item size and handover details. At least 20
                characters.
              </p>
            </div>
            <div>
              <label htmlFor="errand-pickup" className="text-sm font-semibold">
                {type.pickupRequired
                  ? "Collection location"
                  : "Preferred shop or collection area (optional)"}
              </label>
              <textarea
                id="errand-pickup"
                required={type.pickupRequired}
                maxLength={500}
                rows={2}
                value={request.pickup}
                onChange={(event) => update("pickup", event.target.value)}
                className={fieldClass}
                placeholder="Shop, collection point or address"
              />
            </div>
            <div>
              <label
                htmlFor="errand-destination"
                className="text-sm font-semibold"
              >
                {type.id === "other"
                  ? "Where do you need help?"
                  : "Delivery destination"}
              </label>
              <textarea
                id="errand-destination"
                required
                maxLength={500}
                rows={2}
                value={request.destination}
                onChange={(event) => update("destination", event.target.value)}
                className={fieldClass}
                placeholder="Neighbourhood, address and a helpful landmark"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Uses your default address when available. Editing here does not
                change your address book.
              </p>
            </div>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">
                When do you need help?
              </legend>
              {[
                {
                  value: "flexible",
                  label: "Flexible — agree timing with the tasker",
                },
                {
                  value: "scheduled",
                  label: "I have a preferred date and time",
                },
              ].map((option) => (
                <label
                  key={option.value}
                  className="flex min-h-11 items-center gap-3 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:bg-secondary/50"
                >
                  <input
                    type="radio"
                    name="errand-timing"
                    value={option.value}
                    checked={request.timing === option.value}
                    onChange={(event) => update("timing", event.target.value)}
                    className="size-4 shrink-0 accent-primary"
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>
            {request.timing === "scheduled" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="errand-date"
                    className="text-sm font-semibold"
                  >
                    Preferred date
                  </label>
                  <input
                    id="errand-date"
                    type="date"
                    required
                    min={clock.date}
                    value={request.date}
                    onChange={(event) => update("date", event.target.value)}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label
                    id="errand-time-label"
                    className="text-sm font-semibold"
                  >
                    Time window (EAT)
                  </label>
                  <Select
                    required
                    value={request.timeWindow}
                    onValueChange={(value) => update("timeWindow", value)}
                  >
                    <SelectTrigger
                      aria-labelledby="errand-time-label"
                      className="mt-1.5 min-h-11 w-full"
                    >
                      <SelectValue placeholder="Choose a time" />
                    </SelectTrigger>
                    <SelectContent>
                      {bookingTimeWindows.map((window) => (
                        <SelectItem
                          key={window.value}
                          value={window.value}
                          disabled={
                            request.date === clock.date &&
                            window.endMinute <= clock.minute
                          }
                        >
                          {window.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <div>
              <label htmlFor="errand-budget" className="text-sm font-semibold">
                Tasker fee budget, KSh (optional)
              </label>
              <input
                id="errand-budget"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={request.budget}
                onChange={(event) => update("budget", event.target.value)}
                className={fieldClass}
                placeholder="Leave blank to ask for a quote"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                This is your suggested fee for the tasker's work, not a final
                price. Purchases and other expenses need a separate agreement.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="errand-name" className="text-sm font-semibold">
                  Contact name
                </label>
                <input
                  id="errand-name"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={request.contactName}
                  onChange={(event) =>
                    update("contactName", event.target.value)
                  }
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="errand-phone" className="text-sm font-semibold">
                  Phone number
                </label>
                <input
                  id="errand-phone"
                  required
                  type="tel"
                  autoComplete="tel"
                  pattern="[+]?[0-9 ()-]{7,19}"
                  maxLength={20}
                  value={request.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>
            <Button type="submit" size="touch">
              Review errand <ArrowRight aria-hidden="true" />
            </Button>
            <p className="text-xs text-muted-foreground">
              Preview entries are not saved after leaving or refreshing this
              page.
            </p>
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
      </section>
      <aside className="space-y-4 rounded-xl bg-forest p-5 text-market-paper lg:sticky lg:top-24">
        <MapPin aria-hidden="true" className="size-7" />
        <h3 className="font-heading text-xl font-bold">
          Keep it local. Make it clear.
        </h3>
        <p className="text-sm leading-relaxed text-market-paper/85">
          Chiro is built around your neighbourhood. Include the collection point
          and destination so the distance and effort can be understood before a
          price is agreed.
        </p>
        <ul className="space-y-3 text-sm">
          <li>Describe the items and how much needs carrying.</li>
          <li>Separate the tasker fee from any purchases.</li>
          <li>Agree timing, price and handover before work starts.</li>
        </ul>
        <p className="border-t border-white/20 pt-4 text-xs text-market-paper/80">
          Selecting a time does not reserve a tasker or guarantee availability.
        </p>
      </aside>
    </div>
  );
}
