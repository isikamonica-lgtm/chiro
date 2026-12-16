import { useEffect, useState, type FormEvent } from "react";
import {
  Building2,
  ChevronRight,
  Map,
  MapPin,
  Plus,
  RotateCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortalShell } from "@/components/portals/PortalShell";
import { apiRequest, useSession } from "@/features/auth/session";
import { adminNavigation } from "./admin-navigation";

type Level = "COUNTY" | "TOWN" | "NEIGHBOURHOOD";
type Area = {
  id: number;
  name: string;
  level: Level;
  parentId: number | null;
  latitude: number | null;
  longitude: number | null;
  _count: { children: number; users: number; vendors: number };
};
const levels: { value: Level; label: string }[] = [
  { value: "COUNTY", label: "County" },
  { value: "TOWN", label: "Town" },
  { value: "NEIGHBOURHOOD", label: "Neighbourhood" },
];
const countLabel = (count: number, singular: string, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;
const areaNameSorter = new Intl.Collator("en-KE", {
  numeric: true,
  sensitivity: "base",
});
const sortAreas = (areas: Area[]) =>
  [...areas].sort(
    (left, right) =>
      areaNameSorter.compare(left.name, right.name) || left.id - right.id,
  );
function toggleId(current: Set<number>, id: number) {
  const next = new Set(current);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
const inputClass =
  "mt-1 min-h-11 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-forest";

function readArea(value: unknown): Area {
  const row = value as Area;
  if (
    !row ||
    !Number.isSafeInteger(row.id) ||
    typeof row.name !== "string" ||
    !levels.some((item) => item.value === row.level) ||
    (row.parentId !== null && !Number.isSafeInteger(row.parentId)) ||
    (row.latitude !== null && !Number.isFinite(row.latitude)) ||
    (row.longitude !== null && !Number.isFinite(row.longitude)) ||
    !Number.isSafeInteger(row._count?.children) ||
    !Number.isSafeInteger(row._count?.users) ||
    !Number.isSafeInteger(row._count?.vendors)
  )
    throw new Error("The location list could not be read. Try again.");
  return row;
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The location could not be saved. Try again.";
}

function validPoint(latitude: string, longitude: string) {
  if (!latitude.trim() || !longitude.trim())
    throw new Error("Enter both coordinates for the neighbourhood centre.");
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90)
    throw new Error("Latitude must be between -90 and 90.");
  if (!Number.isFinite(lng) || lng < -180 || lng > 180)
    throw new Error("Longitude must be between -180 and 180.");
  return { latitude: lat, longitude: lng };
}

export default function AdminLocationsPage() {
  const session = useSession();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    areas?: Area[];
    error?: string;
  }>();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [expandedCounties, setExpandedCounties] = useState<Set<number>>(
    () => new Set(),
  );
  const [expandedTowns, setExpandedTowns] = useState<Set<number>>(
    () => new Set(),
  );
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const key = String(session?.user.id) + ":" + attempt;
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<unknown>("admin/locations", undefined, controller.signal)
      .then((value) => {
        if (!Array.isArray(value))
          throw new Error("The location list could not be read. Try again.");
        return value.map(readArea);
      })
      .then((areas) => {
        if (!controller.signal.aborted) setLoaded({ key, areas });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoaded({ key, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [key]);
  const ready = loaded?.key === key;
  const areas = ready ? loaded.areas : undefined;
  const selected = areas?.find((area) => area.id === selectedId);
  function refresh() {
    setAttempt((value) => value + 1);
  }
  function choose(area: Area) {
    setSelectedId(area.id);
    setAdding(false);
    setNotice("");
  }
  return (
    <PortalShell
      section="Admin"
      title="Locations"
      subtitle="Choose the areas where Chiro can welcome local shops."
      nav={adminNavigation}
    >
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
          <div>
            <h2 className="font-heading text-lg font-bold">Areas</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Counties contain towns; towns contain neighbourhoods. New areas
              appear in location pickers as soon as they are saved.
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              <RotateCw aria-hidden="true" /> Refresh
            </Button>
            <Button
              type="button"
              variant="marketplace"
              size="sm"
              onClick={() => {
                setAdding(true);
                setSelectedId(null);
                setNotice("");
              }}
            >
              <Plus aria-hidden="true" /> Add area
            </Button>
          </div>
        </div>
        {notice && (
          <p
            role="status"
            className="mx-4 mb-4 rounded-lg bg-secondary p-3 text-sm sm:mx-6"
          >
            {notice}
          </p>
        )}
        {!ready ? (
          <p role="status" className="border-t p-6 text-sm">
            Loading areas...
          </p>
        ) : loaded.error ? (
          <div className="space-y-3 border-t p-6">
            <p role="alert" className="text-sm text-destructive">
              {loaded.error}
            </p>
            <Button type="button" variant="outline" onClick={refresh}>
              Try again
            </Button>
          </div>
        ) : (
          areas && (
            <div className="grid min-h-96 border-t lg:grid-cols-[minmax(16rem,0.9fr)_minmax(0,1.4fr)]">
              <div
                className={
                  "lg:border-r " + (selected || adding ? "hidden lg:block" : "")
                }
              >
                {areas.some((area) => area.level === "COUNTY") ? (
                  <div className="bg-market-paper/40">
                    <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-5">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-forest">
                        Coverage tree
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {countLabel(
                          areas.filter((area) => area.level === "COUNTY")
                            .length,
                          "county",
                          "counties",
                        )}
                      </span>
                    </div>
                    <div className="max-h-[min(34rem,65dvh)] space-y-4 overflow-y-auto overscroll-contain px-3 pb-4 sm:px-4">
                      {areas
                        .filter((area) => area.level === "COUNTY")
                        .sort((left, right) =>
                          areaNameSorter.compare(left.name, right.name),
                        )
                        .map((county) => (
                          <CountyGroup
                            key={county.id}
                            county={county}
                            areas={areas}
                            selectedId={selectedId}
                            expanded={expandedCounties.has(county.id)}
                            expandedTowns={expandedTowns}
                            onChoose={choose}
                            onToggleCounty={() =>
                              setExpandedCounties((current) =>
                                toggleId(current, county.id),
                              )
                            }
                            onToggleTown={(id) =>
                              setExpandedTowns((current) =>
                                toggleId(current, id),
                              )
                            }
                          />
                        ))}
                    </div>
                  </div>
                ) : (
                  <p className="p-6 text-sm text-muted-foreground">
                    No areas yet. Add your first county to begin.
                  </p>
                )}
              </div>
              {adding ? (
                <CreateArea
                  areas={areas}
                  onBack={() => setAdding(false)}
                  onCreated={(id, name, level, parentId) => {
                    setAdding(false);
                    setSelectedId(id);
                    setNotice(name + " added.");
                    if (level === "TOWN" && parentId !== null)
                      setExpandedCounties((current) =>
                        new Set(current).add(parentId),
                      );
                    if (level === "NEIGHBOURHOOD" && parentId !== null) {
                      setExpandedTowns((current) =>
                        new Set(current).add(parentId),
                      );
                      const town = areas.find((area) => area.id === parentId);
                      const countyId = town?.parentId;
                      if (countyId !== null && countyId !== undefined)
                        setExpandedCounties((current) =>
                          new Set(current).add(countyId),
                        );
                    }
                    refresh();
                  }}
                />
              ) : selected ? (
                <AreaDetails
                  key={selected.id}
                  area={selected}
                  areas={areas}
                  onBack={() => setSelectedId(null)}
                  onChanged={(message) => {
                    setNotice(message);
                    refresh();
                  }}
                  onRemoved={() => {
                    setSelectedId(null);
                    setNotice(selected.name + " deleted.");
                    refresh();
                  }}
                />
              ) : (
                <div className="hidden place-items-center p-8 text-center lg:grid">
                  <div>
                    <MapPin
                      aria-hidden="true"
                      className="mx-auto size-9 text-muted-foreground"
                    />
                    <p className="mt-3 font-semibold">Choose an area</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Review its map point, edit it or check whether it can be
                      deleted.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </section>
    </PortalShell>
  );
}

function CountyGroup({
  county,
  areas,
  selectedId,
  expanded,
  expandedTowns,
  onChoose,
  onToggleCounty,
  onToggleTown,
}: {
  county: Area;
  areas: Area[];
  selectedId: number | null;
  expanded: boolean;
  expandedTowns: Set<number>;
  onChoose: (area: Area) => void;
  onToggleCounty: () => void;
  onToggleTown: (id: number) => void;
}) {
  const towns = sortAreas(areas.filter((area) => area.parentId === county.id));
  const neighbourhoodCount = towns.reduce(
    (count, town) =>
      count + areas.filter((area) => area.parentId === town.id).length,
    0,
  );
  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-forest/10">
      <div className="flex items-center gap-1 bg-secondary/55 p-2">
        <AreaButton
          area={county}
          selected={selectedId === county.id}
          count={`${countLabel(towns.length, "town")} · ${countLabel(neighbourhoodCount, "area", "areas")}`}
          onClick={() => onChoose(county)}
        />
        {towns.length > 0 && (
          <ExpandButton
            label={county.name}
            expanded={expanded}
            controls={`county-children-${county.id}`}
            onClick={onToggleCounty}
          />
        )}
      </div>
      {expanded && towns.length > 0 ? (
        <div id={`county-children-${county.id}`} className="space-y-3 p-3">
          {towns.map((town) => {
            const neighbourhoods = sortAreas(
              areas.filter((area) => area.parentId === town.id),
            );
            const townExpanded = expandedTowns.has(town.id);
            return (
              <div key={town.id} className="border-l-2 border-forest/20 pl-2">
                <div className="flex items-center gap-1">
                  <AreaButton
                    area={town}
                    selected={selectedId === town.id}
                    count={countLabel(neighbourhoods.length, "area", "areas")}
                    onClick={() => onChoose(town)}
                  />
                  {neighbourhoods.length > 0 && (
                    <ExpandButton
                      label={town.name}
                      expanded={townExpanded}
                      controls={`town-children-${town.id}`}
                      onClick={() => onToggleTown(town.id)}
                    />
                  )}
                </div>
                {townExpanded && neighbourhoods.length > 0 && (
                  <div
                    id={`town-children-${town.id}`}
                    className="mt-1 space-y-1 pl-3"
                  >
                    {neighbourhoods.map((neighbourhood) => (
                      <AreaButton
                        key={neighbourhood.id}
                        area={neighbourhood}
                        selected={selectedId === neighbourhood.id}
                        onClick={() => onChoose(neighbourhood)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : !towns.length ? (
        <p className="px-4 py-3 text-xs text-muted-foreground">
          No towns yet. Add one to this county.
        </p>
      ) : null}
    </div>
  );
}

function ExpandButton({
  label,
  expanded,
  controls,
  onClick,
}: {
  label: string;
  expanded: boolean;
  controls: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
      aria-expanded={expanded}
      aria-controls={controls}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-xl text-forest transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
    >
      <ChevronRight
        aria-hidden="true"
        className={`size-4 transition-transform ${expanded ? "rotate-90" : ""}`}
      />
    </button>
  );
}

function AreaButton({
  area,
  selected,
  count,
  onClick,
}: {
  area: Area;
  selected: boolean;
  count?: string;
  onClick: () => void;
}) {
  const Icon =
    area.level === "COUNTY" ? Map : area.level === "TOWN" ? Building2 : MapPin;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        "group flex min-h-11 w-full min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest " +
        (selected
          ? "bg-forest text-white shadow-sm"
          : area.level === "NEIGHBOURHOOD"
            ? "bg-market-paper/60 text-foreground hover:bg-secondary/70"
            : "text-foreground hover:bg-white/70")
      }
    >
      <span
        className={
          "flex size-8 shrink-0 items-center justify-center rounded-lg " +
          (selected
            ? "bg-white/15"
            : area.level === "COUNTY"
              ? "bg-forest text-white"
              : "bg-secondary text-forest")
        }
      >
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {area.name}
        </span>
        <span
          className={
            "block text-xs " +
            (selected ? "text-white/75" : "text-muted-foreground")
          }
        >
          {area.level === "COUNTY"
            ? "County"
            : area.level === "TOWN"
              ? "Town"
              : "Neighbourhood"}
          {count ? ` · ${count}` : ""}
        </span>
      </span>
      {area.level === "NEIGHBOURHOOD" && (
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5"
        />
      )}
    </button>
  );
}

function CreateArea({
  areas,
  onBack,
  onCreated,
}: {
  areas: Area[];
  onBack: () => void;
  onCreated: (
    id: number,
    name: string,
    level: Level,
    parentId: number | null,
  ) => void;
}) {
  const [level, setLevel] = useState<Level>("COUNTY");
  const [parentId, setParentId] = useState("");
  const [name, setName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const parents = sortAreas(
    areas.filter(
      (area) => area.level === (level === "TOWN" ? "COUNTY" : "TOWN"),
    ),
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (level !== "COUNTY" && !parentId) {
      setError("Choose a parent area.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const point =
        level === "NEIGHBOURHOOD" ? validPoint(latitude, longitude) : {};
      const result = await apiRequest<{ id: number; name: string }>(
        "admin/locations",
        {
          name: name.trim(),
          level,
          ...(level === "COUNTY" ? {} : { parentId: Number(parentId) }),
          ...point,
        },
      );
      if (!Number.isSafeInteger(result.id))
        throw new Error(
          "The new area could not be confirmed. Refresh the list.",
        );
      onCreated(
        result.id,
        result.name,
        level,
        level === "COUNTY" ? null : Number(parentId),
      );
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="space-y-5 p-4 sm:p-6"
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="lg:hidden"
        onClick={onBack}
      >
        Back to areas
      </Button>
      <h3 className="font-heading text-xl font-bold">Add an area</h3>
      <label className="block text-sm font-medium">
        Level
        <select
          value={level}
          onChange={(event) => {
            setLevel(event.target.value as Level);
            setParentId("");
            setError("");
          }}
          disabled={busy}
          className={inputClass}
        >
          {levels.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      {level !== "COUNTY" && (
        <label className="block text-sm font-medium">
          Parent {level === "TOWN" ? "county" : "town"}
          <select
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            required
            disabled={busy || !parents.length}
            className={inputClass}
          >
            <option value="">
              Choose a {level === "TOWN" ? "county" : "town"}
            </option>
            {parents.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.level === "TOWN"
                  ? " · " +
                    (areas.find((area) => area.id === item.parentId)?.name ??
                      "")
                  : ""}
              </option>
            ))}
          </select>
          {!parents.length && (
            <span className="mt-1 block text-xs text-muted-foreground">
              Add a {level === "TOWN" ? "county" : "town"} first.
            </span>
          )}
        </label>
      )}
      <label className="block text-sm font-medium">
        Area name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={100}
          disabled={busy}
          className={inputClass}
          placeholder={
            level === "NEIGHBOURHOOD"
              ? "e.g. Milimani"
              : "Enter the official area name"
          }
        />
      </label>
      {level === "NEIGHBOURHOOD" && (
        <PointFields
          latitude={latitude}
          longitude={longitude}
          onLatitude={setLatitude}
          onLongitude={setLongitude}
          disabled={busy}
        />
      )}
      <p className="text-sm text-muted-foreground">
        Saved areas appear in the vendor and shopper location lists immediately.
        The neighbourhood centre is used for nearby results; a shop supplies its
        own exact coordinates separately.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          variant="marketplace"
          size="touch"
          disabled={busy || (level !== "COUNTY" && !parents.length)}
        >
          {busy ? "Saving..." : "Add area"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="touch"
          onClick={onBack}
          disabled={busy}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

function AreaDetails({
  area,
  areas,
  onBack,
  onChanged,
  onRemoved,
}: {
  area: Area;
  areas: Area[];
  onBack: () => void;
  onChanged: (message: string) => void;
  onRemoved: () => void;
}) {
  const [name, setName] = useState(area.name);
  const [latitude, setLatitude] = useState(String(area.latitude ?? ""));
  const [longitude, setLongitude] = useState(String(area.longitude ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [typedName, setTypedName] = useState("");
  const linked = area._count.children + area._count.users + area._count.vendors;
  const parent = areas.find((item) => item.id === area.parentId);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const point =
        area.level === "NEIGHBOURHOOD" ? validPoint(latitude, longitude) : {};
      const changed = await apiRequest<{ id: number }>(
        "admin/locations/" + area.id,
        { name: name.trim(), ...point },
        undefined,
        "PATCH",
      );
      if (changed.id !== area.id)
        throw new Error("The change could not be confirmed. Refresh the list.");
      onChanged(name.trim() + " saved.");
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (busy || typedName !== area.name || linked) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(
        "admin/locations/" + area.id,
        undefined,
        undefined,
        "DELETE",
      );
      onRemoved();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0 space-y-6 p-4 sm:p-6">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="lg:hidden"
        onClick={onBack}
      >
        Back to areas
      </Button>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {area.level.toLowerCase()}
          {parent ? " · " + parent.name : ""}
        </p>
        <h3 className="mt-1 font-heading text-xl font-bold">{area.name}</h3>
      </div>
      <form onSubmit={(event) => void save(event)} className="space-y-4">
        <label className="block text-sm font-medium">
          Area name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={100}
            disabled={busy}
            className={inputClass}
          />
        </label>
        {area.level === "NEIGHBOURHOOD" && (
          <PointFields
            latitude={latitude}
            longitude={longitude}
            onLatitude={setLatitude}
            onLongitude={setLongitude}
            disabled={busy}
          />
        )}
        <Button
          type="submit"
          variant="marketplace"
          size="touch"
          disabled={busy}
        >
          {busy ? "Saving..." : "Save changes"}
        </Button>
      </form>
      <div className="space-y-3 border-t pt-5">
        <h4 className="font-semibold">Delete area</h4>
        <p className="text-sm text-muted-foreground">
          Linked records: {area._count.children} child areas,{" "}
          {area._count.users} users and {area._count.vendors} vendors. Delete
          child areas first and move or remove linked accounts and shops before
          deleting this area.
        </p>
        {linked ? (
          <p className="text-sm font-medium text-muted-foreground">
            Deletion is unavailable while this area is in use.
          </p>
        ) : !confirming ? (
          <Button
            type="button"
            variant="destructive"
            onClick={() => setConfirming(true)}
          >
            <Trash2 aria-hidden="true" /> Delete area
          </Button>
        ) : (
          <div className="space-y-3 rounded-lg border border-destructive/30 p-4">
            <p className="text-sm font-semibold">
              This permanently removes {area.name} from location lists.
            </p>
            <label className="block text-sm">
              Type {area.name} to confirm
              <input
                value={typedName}
                onChange={(event) => setTypedName(event.target.value)}
                disabled={busy}
                className={inputClass}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                disabled={busy || typedName !== area.name}
                onClick={() => void remove()}
              >
                {busy ? "Deleting..." : "Confirm deletion"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setConfirming(false);
                  setTypedName("");
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function PointFields({
  latitude,
  longitude,
  onLatitude,
  onLongitude,
  disabled,
}: {
  latitude: string;
  longitude: string;
  onLatitude: (value: string) => void;
  onLongitude: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-medium">
        Centre latitude
        <input
          type="number"
          step="any"
          min={-90}
          max={90}
          required
          value={latitude}
          onChange={(event) => onLatitude(event.target.value)}
          disabled={disabled}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-medium">
        Centre longitude
        <input
          type="number"
          step="any"
          min={-180}
          max={180}
          required
          value={longitude}
          onChange={(event) => onLongitude(event.target.value)}
          disabled={disabled}
          className={inputClass}
        />
      </label>
    </div>
  );
}
