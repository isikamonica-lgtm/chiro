import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Dialog } from "radix-ui";
import { ChevronDown, LocateFixed, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, useSession } from "@/features/auth/session";
import {
  chooseBrowsingArea,
  distanceBetween,
  useBrowsingArea,
  type BrowsingArea,
  type PublicLocation,
} from "@/features/shopper/browsing-area";

function usePlaces(parent: number | null, enabled: boolean) {
  const [attempt, setAttempt] = useState(0);
  const key = `${parent ?? "root"}:${attempt}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    places: PublicLocation[];
    error: string;
  }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    apiRequest<PublicLocation[]>(
      "locations" + (parent === null ? "" : `?parentId=${parent}`),
      undefined,
      controller.signal,
    )
      .then((places) => {
        if (
          !Array.isArray(places) ||
          places.some(
            (place) =>
              !Number.isSafeInteger(place.id) || typeof place.name !== "string",
          )
        )
          throw new Error("Locations could not be read. Try again.");
        if (!controller.signal.aborted)
          setLoaded({
            key,
            places: places.map((place) => ({
              ...place,
              latitude:
                typeof place.latitude === "number" &&
                Number.isFinite(place.latitude) &&
                Math.abs(place.latitude) <= 90
                  ? place.latitude
                  : null,
              longitude:
                typeof place.longitude === "number" &&
                Number.isFinite(place.longitude) &&
                Math.abs(place.longitude) <= 180
                  ? place.longitude
                  : null,
            })),
            error: "",
          });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({
            key,
            places: [],
            error:
              error instanceof Error
                ? error.message
                : "Locations could not be loaded.",
          });
      });
    return () => controller.abort();
  }, [key, parent, enabled]);
  return {
    places: enabled && loaded?.key === key ? loaded.places : [],
    loading: enabled && loaded?.key !== key,
    error: enabled && loaded?.key === key ? loaded.error : "",
    retry: () => setAttempt((value) => value + 1),
  };
}

export function BrowsingAreaBar() {
  const area = useBrowsingArea();
  const session = useSession();
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          size="touch"
          className="w-full min-w-0 justify-center gap-2 px-0 text-left text-xs text-market-paper hover:bg-white/10 hover:text-market-paper aria-expanded:bg-white/10 aria-expanded:text-market-paper focus-visible:ring-market-paper/60 sm:text-sm dark:hover:bg-white/10"
        >
          <MapPin aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">
            {area
              ? `Browse near ${area.path.join(" · ")}`
              : "Choose your browsing area"}
          </span>
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/55" />
        <Dialog.Content className="fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-50 mx-auto max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto rounded-xl border bg-card p-4 text-card-foreground shadow-xl sm:p-6">
          <Dialog.Title className="pr-10 font-heading text-2xl font-bold">
            Where are you browsing?
          </Dialog.Title>
          <Dialog.Description className="mt-2 pr-5 text-sm text-muted-foreground">
            Choose an area manually, or use GPS to suggest a neighbourhood
            within your selected town. This does not change your delivery
            address.
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              size="touch-icon"
              aria-label="Close browsing area"
              className="absolute top-2 right-2"
            >
              <X aria-hidden="true" />
            </Button>
          </Dialog.Close>
          <AreaForm
            key={session?.user.id ?? "guest"}
            area={area}
            onDone={() => setOpen(false)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function AreaForm({
  area,
  onDone,
}: {
  area: BrowsingArea | null;
  onDone: () => void;
}) {
  const [county, setCounty] = useState(area ? String(area.countyId) : "");
  const [town, setTown] = useState(area ? String(area.townId) : "");
  const [neighbourhood, setNeighbourhood] = useState(
    area ? String(area.id) : "",
  );
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  const alive = useRef(true);
  const counties = usePlaces(null, true);
  const towns = usePlaces(county ? Number(county) : null, !!county);
  const areas = usePlaces(town ? Number(town) : null, !!town);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const chosen = areas.places.find(
    (place) => String(place.id) === neighbourhood,
  );
  function goShopping(value: BrowsingArea | null) {
    const persisted = chooseBrowsingArea(value);
    const params = new URLSearchParams(
      location.pathname === "/products" ? location.search : "",
    );
    params.delete("page");
    params.delete("rating");
    params.delete("promotion");
    params.delete("subcategory");
    if (value)
      params.set(
        "scope",
        value.latitude !== null && value.longitude !== null ? "nearby" : "all",
      );
    else params.delete("scope");
    if (!persisted)
      window.dispatchEvent(
        new CustomEvent("chiro:shopper-notification", {
          detail:
            "Browsing area changed for this visit only. Browser storage is unavailable.",
        }),
      );
    onDone();
    // Service/tasker discovery is still a preview; keep its current context.
    if (
      location.pathname.startsWith("/services") ||
      location.pathname === "/errands"
    )
      return;
    navigate({ pathname: "/products", search: params.toString() });
  }
  function locate() {
    if (!navigator.geolocation) {
      setMessage(
        "GPS is unavailable. Choose your neighbourhood manually below.",
      );
      return;
    }
    setLocating(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!alive.current) return;
        const mapped = areas.places
          .filter(
            (place) =>
              Number.isFinite(place.latitude) &&
              Number.isFinite(place.longitude),
          )
          .map((place) => ({
            place,
            distance: distanceBetween(position.coords, {
              latitude: place.latitude!,
              longitude: place.longitude!,
            }),
          }))
          .sort((a, b) => a.distance - b.distance);
        const nearest = mapped[0];
        if (nearest && nearest.distance <= 10) {
          setNeighbourhood(String(nearest.place.id));
          setMessage(
            `Suggested ${nearest.place.name}. Confirm it below, or choose another neighbourhood.`,
          );
        } else
          setMessage(
            "No mapped neighbourhood was found near that position in this town. Choose your area manually or change the town.",
          );
        setLocating(false);
      },
      () => {
        if (alive.current) {
          setLocating(false);
          setMessage(
            "Location was denied or could not be detected. You can still choose your neighbourhood manually.",
          );
        }
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }
  const selections = [
    {
      label: "County",
      value: county,
      data: counties,
      enabled: true,
      change: (value: string) => {
        setCounty(value);
        setTown("");
        setNeighbourhood("");
        setMessage("");
      },
    },
    {
      label: "Town",
      value: town,
      data: towns,
      enabled: !!county,
      change: (value: string) => {
        setTown(value);
        setNeighbourhood("");
        setMessage("");
      },
    },
    {
      label: "Neighbourhood",
      value: neighbourhood,
      data: areas,
      enabled: !!town,
      change: setNeighbourhood,
    },
  ];
  return (
    <form
      className="mt-5 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const countyPlace = counties.places.find(
          (place) => String(place.id) === county,
        );
        const townPlace = towns.places.find(
          (place) => String(place.id) === town,
        );
        if (chosen && countyPlace && townPlace)
          goShopping({
            ...chosen,
            countyId: Number(county),
            townId: Number(town),
            path: [countyPlace.name, townPlace.name, chosen.name],
          });
      }}
    >
      {selections.map(({ label, value, data, enabled, change }) => (
        <div key={label}>
          <label id={`area-${label}`} className="text-sm font-semibold">
            {label}
          </label>
          <Select
            value={value}
            onValueChange={change}
            disabled={
              !enabled || data.loading || !data.places.length || locating
            }
          >
            <SelectTrigger
              aria-labelledby={`area-${label}`}
              className="mt-1.5 min-h-11 w-full"
            >
              <SelectValue
                placeholder={
                  data.loading
                    ? "Loading areas…"
                    : `Choose ${label.toLowerCase()}`
                }
              />
            </SelectTrigger>
            <SelectContent>
              {data.places.map((place) => (
                <SelectItem key={place.id} value={String(place.id)}>
                  {place.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {data.error && (
            <div role="alert" className="mt-2 text-sm text-destructive">
              {data.error}
              <Button type="button" variant="ghost" onClick={data.retry}>
                Try again
              </Button>
            </div>
          )}
          {enabled && !data.loading && !data.error && !data.places.length && (
            <p className="mt-2 text-xs text-muted-foreground">
              {label === "County"
                ? "No counties have been added yet. You can close this picker and browse the demo catalogue until locations are available."
                : `No ${label.toLowerCase()} options are available here yet. Try another area.`}
            </p>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="touch"
        disabled={!town || areas.loading || !areas.places.length || locating}
        onClick={locate}
      >
        <LocateFixed aria-hidden="true" />
        {locating ? "Finding your area…" : "Suggest area using GPS"}
      </Button>
      {!town && (
        <p className="text-xs text-muted-foreground">
          Choose a county and town first. GPS suggests an area for you to
          confirm; it never selects one without your approval.
        </p>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
      <p className="rounded-lg bg-secondary p-3 text-xs leading-relaxed">
        Nearby means about 3 km in a straight line from the selected
        neighbourhood centre. Travel time and delivery coverage may differ.{" "}
        {chosen && (chosen.latitude === null || chosen.longitude === null)
          ? "This area has no map centre; you can browse, but distances will be unavailable."
          : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="touch" disabled={!chosen || locating}>
          Confirm browsing area
        </Button>
        {area && (
          <Button
            type="button"
            variant="ghost"
            size="touch"
            onClick={() => goShopping(null)}
          >
            Clear browsing area
          </Button>
        )}
      </div>
    </form>
  );
}
