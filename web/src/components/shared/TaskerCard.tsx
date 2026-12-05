import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { errandTypes } from "@/features/shopper/errands";
import type { TaskerProfile } from "@/features/shopper/taskers";

export function TaskerCard({
  tasker,
  actionTabIndex,
  headingLevel = 3,
}: {
  tasker: TaskerProfile;
  actionTabIndex?: number;
  headingLevel?: 3 | 4;
}) {
  const Heading = `h${headingLevel}` as const;
  const initials = tasker.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
  return (
    <article className="lift-on-hover flex h-full min-w-0 flex-col rounded-lg border bg-card p-3 text-card-foreground shadow-md hover:border-input">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="grid size-18 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary font-heading text-2xl font-bold text-secondary-foreground">
          {tasker.photoUrl ? (
            <img
              src={tasker.photoUrl}
              alt=""
              width="72"
              height="72"
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <span aria-hidden="true">{initials}</span>
          )}
        </div>
        <span className="rounded-full bg-secondary/70 px-2 py-1 text-xs text-secondary-foreground">
          Sample profile
        </span>
      </div>
      <Heading className="font-heading text-lg font-bold">
        {tasker.name}
      </Heading>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
        {tasker.locality}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {tasker.introduction}
      </p>
      <ul
        aria-label={`${tasker.name}'s example errands`}
        className="mt-3 mb-5 flex flex-wrap gap-1.5"
      >
        {tasker.errandTypes.map((id) => (
          <li
            key={id}
            className="rounded-md bg-secondary/70 px-2 py-1 text-xs text-secondary-foreground"
          >
            {errandTypes.find((type) => type.id === id)?.title}
          </li>
        ))}
      </ul>
      <Button
        asChild
        variant="marketplace"
        size="touch"
        className="mt-auto h-auto min-h-11 w-full whitespace-normal px-2 text-xs sm:text-sm"
      >
        <Link
          to={`/errands?type=${encodeURIComponent(tasker.errandTypes[0] ?? "other")}`}
          tabIndex={actionTabIndex}
          aria-label={`Explore errands like ${tasker.name}'s`}
        >
          Explore errands{" "}
          <ArrowRight aria-hidden="true" className="hidden size-4 sm:block" />
        </Link>
      </Button>
    </article>
  );
}
