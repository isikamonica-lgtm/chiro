import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

const autoAdvanceMs = 30_000;
const maxVisibleCards = 4;
const scrollSettleMs = 120;
const motionQuery = "(prefers-reduced-motion: reduce)";
const arrowClass =
  "absolute top-1/2 z-20 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-market-paper/50 bg-ink/85 text-market-paper opacity-70 shadow-sm hover:bg-ink hover:opacity-100 focus-visible:bg-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-market-paper motion-safe:transition-[opacity,background-color]";

function subscribeToMotion(onChange: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

function getCardStep(track: HTMLUListElement) {
  const first = track.children.item(0);
  const second = track.children.item(1);
  return first && second
    ? second.getBoundingClientRect().left - first.getBoundingClientRect().left
    : 0;
}

function getOriginalIndex(index: number, buffer: number, count: number) {
  return buffer + ((((index - buffer) % count) + count) % count);
}

const panelColors = {
  forest: "bg-forest text-market-paper",
  clay: "bg-clay text-market-paper",
  sage: "bg-secondary text-secondary-foreground",
};

type FeaturedCarouselProps<T extends { id: string }> = {
  title: string;
  items: readonly T[];
  tone: keyof typeof panelColors;
  itemLabel: string;
  headingLevel?: 2 | 3;
  description?: string;
  action?: ReactNode;
  renderItem: (item: T, duplicate: boolean) => ReactNode;
};

export function FeaturedCarousel<T extends { id: string }>({
  title,
  items,
  tone,
  itemLabel,
  headingLevel = 3,
  description,
  action,
  renderItem,
}: FeaturedCarouselProps<T>) {
  const Heading = `h${headingLevel}` as const;
  const titleId = useId();
  const trackId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const reduceMotion = useSyncExternalStore(
    subscribeToMotion,
    getReducedMotion,
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = items.length;
  const buffer = count > maxVisibleCards ? maxVisibleCards : 0;
  const trackItems = [
    ...(buffer ? items.slice(-buffer) : []),
    ...items,
    ...items.slice(0, buffer),
  ];

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track)
      track.scrollTo({
        left: buffer * getCardStep(track),
        behavior: "instant",
      });
    return () => window.clearTimeout(settleTimer.current);
  }, [buffer, count]);

  function handleTrackScroll() {
    if (!buffer) return;
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const track = trackRef.current;
      if (!track) return;
      const step = getCardStep(track);
      if (step <= 0) return;
      const current = Math.round(track.scrollLeft / step);
      const original = getOriginalIndex(current, buffer, count);
      // The duplicate and original windows show the same cards at this point.
      if (original !== current)
        track.scrollTo({ left: original * step, behavior: "instant" });
    }, scrollSettleMs);
  }

  const move = useCallback(
    (direction: -1 | 1) => {
      const track = trackRef.current;
      if (!track) return;

      const step = getCardStep(track);
      if (step <= 0) return;
      const current = Math.round(track.scrollLeft / step);

      if (buffer) {
        const original = getOriginalIndex(current, buffer, count);
        if (original !== current)
          track.scrollTo({ left: original * step, behavior: "instant" });
        track.scrollTo({
          left: (original + direction) * step,
          behavior: reduceMotion ? "instant" : "smooth",
        });
        return;
      }

      const lastIndex = Math.round(
        (track.scrollWidth - track.clientWidth) / step,
      );
      if (lastIndex <= 0) return;
      const next = (current + direction + lastIndex + 1) % (lastIndex + 1);
      const wraps = Math.abs(next - current) > 1;
      track.scrollTo({
        left: step * next,
        behavior: reduceMotion || wraps ? "instant" : "smooth",
      });
    },
    [buffer, count, reduceMotion],
  );

  useEffect(() => {
    if (reduceMotion || hovered || focused) return;
    const timer = window.setInterval(() => move(1), autoAdvanceMs);
    return () => window.clearInterval(timer);
  }, [reduceMotion, hovered, focused, move]);

  return (
    <section
      aria-labelledby={titleId}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
      className={`min-w-0 rounded-xl p-3 sm:p-5 ${panelColors[tone]}`}
    >
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <Heading
            id={titleId}
            className="font-heading text-xl font-bold sm:text-2xl"
          >
            {title}
          </Heading>
          {description && (
            <p className="mt-1 text-sm leading-relaxed opacity-90">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>

      <div className="relative">
        <button
          type="button"
          aria-label={`Previous ${itemLabel}`}
          aria-controls={trackId}
          className={`${arrowClass} -left-2.5 sm:-left-3.5`}
          onClick={() => move(-1)}
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          aria-label={`Next ${itemLabel}`}
          aria-controls={trackId}
          className={`${arrowClass} -right-2.5 sm:-right-3.5`}
          onClick={() => move(1)}
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
        <ul
          id={trackId}
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="grid snap-x snap-mandatory auto-cols-[calc((100%-0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain py-2 scrollbar-none md:auto-cols-[calc((100%-2.25rem)/4)] [&::-webkit-scrollbar]:hidden"
        >
          {trackItems.map((item, index) => {
            const segment =
              index < buffer
                ? "before"
                : index >= buffer + count
                  ? "after"
                  : "original";
            const duplicate = segment !== "original";
            return (
              <li
                key={`${segment}-${item.id}`}
                aria-hidden={duplicate || undefined}
                className="min-w-0 snap-start"
              >
                {renderItem(item, duplicate)}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
