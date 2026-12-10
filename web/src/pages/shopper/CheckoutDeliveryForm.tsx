import { deliveryText } from "@/features/shopper/checkout";
import type { FormEvent } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DeliveryAddress } from "@/features/shopper/addresses";

export type DeliveryInput = {
  selectedId: string;
  label: string;
  recipient: string;
  phone: string;
  address: string;
  instructions: string;
  save: boolean;
  makeDefault: boolean;
};
const field =
  "mt-1.5 min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
export function CheckoutDeliveryForm({
  input,
  addresses,
  onChange,
  onSubmit,
  disabled,
}: {
  input: DeliveryInput;
  addresses: readonly DeliveryAddress[];
  onChange: (value: DeliveryInput) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  disabled: boolean;
}) {
  function edit(
    key: "recipient" | "phone" | "address" | "instructions",
    value: string,
  ) {
    onChange({ ...input, selectedId: "", [key]: value });
  }
  return (
    <form
      id="checkout-details"
      onSubmit={onSubmit}
      className="rounded-xl border bg-card p-4 sm:p-5"
    >
      <fieldset disabled={disabled} className="space-y-4">
        <legend className="mb-4 flex items-center gap-2 font-heading text-xl font-bold">
          <MapPin aria-hidden="true" className="size-5" />
          Delivery details
        </legend>
        {addresses.length > 0 && (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">
              Choose a delivery address
            </legend>
            {addresses.map((entry) => (
              <label
                key={entry.id}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-secondary/30"
              >
                <input
                  type="radio"
                  name="saved-address"
                  checked={input.selectedId === entry.id}
                  onChange={() =>
                    onChange({
                      selectedId: entry.id,
                      label: entry.label,
                      recipient: entry.recipient,
                      phone: entry.phone,
                      address: entry.address,
                      instructions: entry.instructions,
                      save: false,
                      makeDefault: false,
                    })
                  }
                  className="mt-1 size-4 accent-primary"
                />
                <span className="min-w-0 text-sm">
                  <span className="font-semibold">
                    {entry.label}
                    {entry.isDefault ? " · Default" : ""}
                  </span>
                  <span className="mt-1 block">
                    {entry.recipient} · {entry.phone}
                  </span>
                  <span className="block text-muted-foreground wrap-anywhere">
                    {entry.address}
                  </span>
                </span>
              </label>
            ))}
            <Button
              type="button"
              variant="outline"
              size="touch"
              onClick={() =>
                onChange({
                  selectedId: "",
                  label: "",
                  recipient: "",
                  phone: "",
                  address: "",
                  instructions: "",
                  save: false,
                  makeDefault: false,
                })
              }
            >
              Add a new address
            </Button>
          </fieldset>
        )}
        <div>
          <label htmlFor="delivery-recipient" className="text-sm font-semibold">
            Recipient name
          </label>
          <input
            id="delivery-recipient"
            autoComplete="name"
            required
            maxLength={100}
            value={input.recipient}
            onChange={(e) => edit("recipient", e.target.value)}
            className={field}
          />
        </div>
        <div>
          <label htmlFor="delivery-phone" className="text-sm font-semibold">
            Phone number
          </label>
          <input
            id="delivery-phone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={20}
            pattern="[+]?[0-9 ()-]{7,19}"
            value={input.phone}
            onChange={(e) => edit("phone", e.target.value)}
            placeholder="e.g. 0712 345 678"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="delivery-address" className="text-sm font-semibold">
            Delivery address
          </label>
          <textarea
            id="delivery-address"
            autoComplete="street-address"
            required
            maxLength={200}
            rows={3}
            value={input.address}
            onChange={(e) => edit("address", e.target.value)}
            placeholder="Area, street, building or house number"
            className={field}
          />
        </div>
        <div>
          <label
            htmlFor="delivery-instructions"
            className="text-sm font-semibold"
          >
            Delivery instructions (optional)
          </label>
          <textarea
            id="delivery-instructions"
            maxLength={200}
            rows={2}
            value={input.instructions}
            onChange={(e) => edit("instructions", e.target.value)}
            placeholder="A landmark or how to find the entrance"
            className={field}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Keep the recipient, address and directions within 200 characters in
          total ({deliveryText(input).length}/200).
        </p>
        {!input.selectedId && (
          <>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={input.save}
                onChange={(e) => onChange({ ...input, save: e.target.checked })}
                className="size-4 accent-primary"
              />
              Save to my addresses on this browser
            </label>
            {input.save && (
              <>
                <div>
                  <label
                    htmlFor="address-label"
                    className="text-sm font-semibold"
                  >
                    Address label
                  </label>
                  <input
                    id="address-label"
                    required
                    maxLength={40}
                    value={input.label}
                    onChange={(e) =>
                      onChange({ ...input, label: e.target.value })
                    }
                    placeholder="Home or Work"
                    className={field}
                  />
                </div>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={input.makeDefault || addresses.length === 0}
                    disabled={addresses.length === 0}
                    onChange={(e) =>
                      onChange({ ...input, makeDefault: e.target.checked })
                    }
                    className="size-4 accent-primary"
                  />
                  Make default
                </label>
              </>
            )}
          </>
        )}
      </fieldset>
    </form>
  );
}
