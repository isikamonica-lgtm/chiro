import { ChevronDown, Star } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  categories,
  priceBounds,
  promotions,
  ratings,
  readCatalogueFilters,
} from "@/features/shopper/catalogue";

export type CatalogueChoice = "category" | "rating" | "promotion";

export function FilterChoices({
  legend,
  options,
  selected,
  onToggle,
  showStars = false,
  defaultOpen = false,
}: {
  legend: string;
  options: readonly { value: string; label: string }[];
  selected: readonly string[];
  onToggle: (value: string) => void;
  showStars?: boolean;
  defaultOpen?: boolean;
}) {
  const prefix = useId();
  const [expanded, setExpanded] = useState(defaultOpen);

  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="touch"
        className="w-full justify-between px-1 font-heading text-base font-bold"
        aria-expanded={expanded}
        aria-controls={prefix}
        onClick={() => setExpanded(!expanded)}
      >
        {legend}
        <ChevronDown
          aria-hidden="true"
          className={expanded ? "size-4 rotate-180" : "size-4"}
        />
      </Button>
      <fieldset id={prefix} hidden={!expanded} className="mt-1.5">
        <legend className="sr-only">{legend}</legend>
        {options.map(({ value, label }) => (
          <div key={value} className="flex min-h-11 items-center gap-3">
            <Checkbox
              id={`${prefix}-${value}`}
              checked={selected.includes(value)}
              onCheckedChange={() => onToggle(value)}
            />
            <label
              htmlFor={`${prefix}-${value}`}
              className="flex min-h-11 flex-1 cursor-pointer items-center text-sm leading-snug"
            >
              <span className={showStars ? "sr-only" : undefined}>{label}</span>
              {showStars && (
                <span className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      className={
                        index < Number(value)
                          ? "size-4 fill-current text-amber-500"
                          : "size-4 text-muted-foreground"
                      }
                    />
                  ))}
                </span>
              )}
            </label>
          </div>
        ))}
      </fieldset>
    </div>
  );
}

export function PriceRangeFilter({
  price,
  onPriceChange,
  bounds = priceBounds,
  title = "Price range",
}: {
  price: ReturnType<typeof readCatalogueFilters>["price"];
  onPriceChange: (value: number[]) => void;
  bounds?: [number, number];
  title?: string;
}) {
  const labelId = useId();
  const errorId = useId();
  const appliedRange = price.join(":");
  const [draft, setDraft] = useState<{
    appliedRange: string;
    min: string;
    max: string;
    invalid: boolean;
  }>();
  const values =
    draft?.appliedRange === appliedRange
      ? draft
      : {
          appliedRange,
          min: String(price[0]),
          max: String(price[1]),
          invalid: false,
        };

  function applyPrices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const min = Number(values.min);
    const max = Number(values.max);
    if (min > max) {
      setDraft({ ...values, invalid: true });
      return;
    }
    setDraft(undefined);
    onPriceChange([min, max]);
  }

  return (
    <div className="border-t pt-4">
      <h2 id={labelId} className="font-heading text-base font-bold">
        {title}
      </h2>
      <Slider
        aria-labelledby={labelId}
        value={price}
        min={bounds[0]}
        max={bounds[1]}
        step={1}
        onValueChange={onPriceChange}
        className="mt-1 min-h-11 touch-pan-y **:data-[slot=slider-track]:bg-border"
      />
      <form onSubmit={applyPrices} className="grid grid-cols-2 gap-2">
        {(["min", "max"] as const).map((field) => (
          <label
            key={field}
            className="grid min-w-0 gap-1 text-xs font-semibold"
          >
            {field === "min" ? "Min (KSh)" : "Max (KSh)"}
            <input
              type="number"
              inputMode="numeric"
              min={bounds[0]}
              max={bounds[1]}
              step={1}
              required
              value={values[field]}
              aria-invalid={values.invalid || undefined}
              aria-describedby={values.invalid ? errorId : undefined}
              onChange={(event) =>
                setDraft({
                  ...values,
                  [field]: event.target.value,
                  invalid: false,
                })
              }
              className="h-11 min-w-0 rounded-md border border-input bg-background px-2 text-base font-normal tabular-nums focus-visible:outline-ring aria-invalid:border-destructive"
            />
          </label>
        ))}
        {values.invalid && (
          <p
            id={errorId}
            role="alert"
            className="col-span-2 text-sm text-destructive"
          >
            Minimum price must be at or below maximum price.
          </p>
        )}
        <Button
          type="submit"
          variant="outline"
          size="touch"
          className="col-span-2"
        >
          Apply price
        </Button>
      </form>
    </div>
  );
}

export function CatalogueFilters({
  filters,
  onToggle,
  onPriceChange,
  categoryOptions = categories,
}: {
  filters: ReturnType<typeof readCatalogueFilters>;
  onToggle: (filter: CatalogueChoice, value: string) => void;
  onPriceChange: (value: number[]) => void;
  categoryOptions?: readonly { value: string; label: string }[];
}) {
  return (
    <div className="space-y-5">
      <FilterChoices
        legend="Categories"
        defaultOpen
        options={categoryOptions}
        selected={filters.categories}
        onToggle={(value) => onToggle("category", value)}
      />

      <PriceRangeFilter price={filters.price} onPriceChange={onPriceChange} />

      <div className="border-t pt-4">
        <FilterChoices
          legend="Review rating"
          showStars
          options={ratings}
          selected={filters.ratings}
          onToggle={(value) => onToggle("rating", value)}
        />
      </div>

      <div className="border-t pt-4">
        <FilterChoices
          legend="Promotions"
          options={promotions}
          selected={filters.promotions}
          onToggle={(value) => onToggle("promotion", value)}
        />
      </div>
    </div>
  );
}
