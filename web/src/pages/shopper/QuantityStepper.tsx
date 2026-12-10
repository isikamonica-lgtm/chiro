import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";

export function QuantityStepper({
  quantity,
  maximum,
  onChange,
  label = "Quantity",
  minimum = 1,
  disabled = false,
  commitOnBlur = false,
}: {
  quantity: number;
  maximum: number;
  minimum?: number;
  disabled?: boolean;
  commitOnBlur?: boolean;
  onChange: (quantity: number) => void;
  label?: string;
}) {
  const inputId = useId();
  const [emptyInput, setEmptyInput] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  function changeQuantity(value: number) {
    setEmptyInput(false);
    setDraft(null);
    onChange(Math.min(maximum, Math.max(minimum, Math.trunc(value))));
  }

  return (
    <div className="flex w-fit items-center gap-1 rounded-lg border bg-card">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <Button
        type="button"
        variant="ghost"
        size="touch-icon"
        aria-label={"Decrease " + label.toLowerCase()}
        disabled={disabled || quantity <= minimum}
        onClick={() => changeQuantity(quantity - 1)}
      >
        <Minus aria-hidden="true" className="size-4" />
      </Button>
      <input
        id={inputId}
        type="number"
        inputMode="numeric"
        min={minimum}
        max={maximum}
        step={1}
        disabled={disabled}
        value={
          commitOnBlur && draft !== null ? draft : emptyInput ? "" : quantity
        }
        onChange={(event) => {
          if (commitOnBlur) {
            const value = event.currentTarget.valueAsNumber;
            setDraft(
              Number.isFinite(value)
                ? String(
                    Math.min(maximum, Math.max(minimum, Math.trunc(value))),
                  )
                : "",
            );
            return;
          }
          const value = event.currentTarget.valueAsNumber;
          if (Number.isFinite(value)) changeQuantity(value);
          else setEmptyInput(true);
        }}
        onBlur={() => {
          if (commitOnBlur && draft !== null && draft !== "")
            changeQuantity(Number(draft));
          setDraft(null);
          setEmptyInput(false);
        }}
        onKeyDown={(event) => {
          if (commitOnBlur && event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        className="h-11 w-12 rounded-sm bg-transparent text-center text-base font-semibold tabular-nums focus-visible:outline-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none sm:w-16"
      />
      <Button
        type="button"
        variant="ghost"
        size="touch-icon"
        aria-label={"Increase " + label.toLowerCase()}
        disabled={disabled || quantity >= maximum}
        onClick={() => changeQuantity(quantity + 1)}
      >
        <Plus aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
