import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { Dialog } from "radix-ui";

import { Button } from "@/components/ui/button";
import {
  shopperSearchLabel,
  type ShopperSearchDestination,
} from "@/features/browse/search";
import { ShopperSearch } from "./ShopperSearch";

export function MobileShopperSearch({
  destination = "/products",
}: {
  destination?: ShopperSearchDestination;
}) {
  const [open, setOpen] = useState(false);
  const label = shopperSearchLabel(destination);

  useEffect(() => {
    if (!open) return;

    const desktop = window.matchMedia("(min-width: 40rem)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="touch-icon"
          aria-label={label}
          className="sm:hidden"
        >
          <Search aria-hidden="true" className="size-5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/55" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-xl border bg-card p-4 text-card-foreground shadow-xl"
        >
          <Dialog.Title className="flex min-h-11 items-center pr-12 font-heading text-lg font-semibold">
            {label}
          </Dialog.Title>
          <ShopperSearch
            destination={destination}
            className="mt-2 [&_input]:text-base"
            onSubmitted={() => setOpen(false)}
          />
          <Dialog.Close asChild>
            <Button
              type="button"
              variant="ghost"
              size="touch-icon"
              aria-label="Close search"
              className="absolute top-4 right-4"
            >
              <X aria-hidden="true" className="size-5" />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
