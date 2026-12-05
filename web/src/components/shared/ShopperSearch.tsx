import { useId } from "react";
import type { FormEvent } from "react";
import { Search } from "lucide-react";
import { useMatch, useNavigate, useSearchParams } from "react-router";
import {
  shopperSearchLabel,
  type ShopperSearchDestination,
} from "@/features/browse/search";

type ShopperSearchProps = {
  destination: ShopperSearchDestination;
  className?: string;
  onSubmitted?: () => void;
};

export function ShopperSearch({
  destination,
  className,
  onSubmitted,
}: ShopperSearchProps) {
  const inputId = useId();
  const navigate = useNavigate();
  const isListing = useMatch(destination) !== null;
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const label = shopperSearchLabel(destination);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const search = String(
      new FormData(event.currentTarget).get("q") ?? "",
    ).trim();
    const next = new URLSearchParams(isListing ? searchParams : undefined);
    if (search) next.set("q", search);
    else next.delete("q");
    next.delete("page");
    navigate({
      pathname: destination,
      search: next.toString() ? `?${next}` : "",
    });
    onSubmitted?.();
  }

  return (
    <form role="search" onSubmit={submitSearch} className={className}>
      <div className="flex w-full">
        <label className="sr-only" htmlFor={inputId}>
          {label}
        </label>
        <input
          key={`${destination}:${query}`}
          className="min-h-11 min-w-0 flex-1 rounded-l-lg border border-input bg-background px-3 text-sm focus-visible:relative focus-visible:z-10"
          type="search"
          id={inputId}
          name="q"
          placeholder={label}
          defaultValue={query}
        />
        <button
          className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-r-lg bg-primary text-primary-foreground hover:bg-primary/90"
          type="submit"
          aria-label="Search"
        >
          <Search aria-hidden="true" className="size-5" />
        </button>
      </div>
    </form>
  );
}
