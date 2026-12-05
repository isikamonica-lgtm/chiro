import { Link } from "react-router";
import { MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { serviceModes, type ServiceListing } from "@/features/shopper/services";
import { browseCategories } from "@/features/browse/categories";
import { WishlistButton } from "./WishlistButton";
import { ServiceIllustration, ServicePrice } from "./ServicePresentation";

export function ServiceCard({
  service,
  catalogueSearch,
  actionTabIndex,
  headingLevel = 3,
}: {
  service: ServiceListing;
  catalogueSearch?: string;
  actionTabIndex?: number;
  headingLevel?: 3 | 4;
}) {
  const Heading = `h${headingLevel}` as const;
  const category = browseCategories["/services"].find(
    ({ slug }) => slug === service.category,
  );
  const modeLabels = serviceModes.filter(({ value }) =>
    service.modes.includes(value),
  );
  return (
    <article className="relative lift-on-hover flex h-full min-w-0 flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-md hover:border-input">
      <ServiceIllustration category={service.category} />
      <WishlistButton
        item={service}
        kind="service"
        tabIndex={actionTabIndex}
        className="absolute top-2 right-2"
      />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-primary">
          {category?.label}
        </p>
        <Heading className="line-clamp-1 font-heading text-base leading-snug font-bold">
          <Link
            to={"/services/" + encodeURIComponent(service.id)}
            state={{ catalogueSearch }}
            tabIndex={actionTabIndex}
            className="hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
          >
            {service.name}
          </Link>
        </Heading>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {service.provider.businessName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            With {service.provider.ownerName}
          </p>
        </div>
        <p className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{service.provider.locality}</span>
        </p>
        <p
          className="flex items-center gap-1 text-xs"
          aria-label={`Rated ${service.rating.score} out of 5 from ${service.rating.count} sample reviews`}
        >
          <Star
            aria-hidden="true"
            className="size-3.5 fill-amber-500 text-amber-500"
          />
          {service.rating.score.toFixed(1)}{" "}
          <span className="text-muted-foreground">
            ({service.rating.count})
          </span>
        </p>
        <div className="flex flex-wrap gap-1">
          {modeLabels.map(({ value, label }) => (
            <span
              key={value}
              className="rounded-md bg-secondary/70 px-1.5 py-1 text-[10px] text-secondary-foreground"
            >
              {label}
            </span>
          ))}
        </div>
        <div className="mt-auto border-t pt-3">
          <ServicePrice service={service} />
        </div>
        <Button
          asChild
          variant="marketplace"
          size="touch"
          className="relative z-10 mt-1 w-full"
        >
          <Link
            to={"/services/" + encodeURIComponent(service.id)}
            state={{ catalogueSearch }}
            tabIndex={actionTabIndex}
            aria-label={`View ${service.name} details`}
          >
            View service
          </Link>
        </Button>
      </div>
    </article>
  );
}
