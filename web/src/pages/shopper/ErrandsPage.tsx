import { useRef } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ArrowRight,
  ClipboardList,
  FileText,
  Handshake,
  MapPin,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CatalogueHero } from "@/components/shared/CatalogueLayout";
import {
  errandTypes,
  findErrandType,
  type ErrandType,
} from "@/features/shopper/errands";
import { ErrandRequestForm } from "./ErrandRequestForm";

const icons = {
  shopping: ShoppingBag,
  parcel: Package,
  laundry: Shirt,
  documents: FileText,
  collection: MapPin,
  other: Sparkles,
};

function ErrandTypeCard({
  type,
  selected,
  onSelect,
}: {
  type: ErrandType;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = icons[type.id];
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={selected}
      onClick={onSelect}
      className={`h-auto min-h-44 w-full flex-col items-start justify-start gap-3 rounded-xl p-5 text-left whitespace-normal shadow-sm transition-transform hover:-translate-y-1 motion-reduce:transform-none ${selected ? "border-primary bg-secondary text-secondary-foreground" : "bg-card"}`}
    >
      <span className="flex w-full items-center justify-between">
        <Icon aria-hidden="true" className="size-6" />
        <ArrowRight aria-hidden="true" className="size-4" />
      </span>
      <span className="font-heading text-base font-bold">{type.title}</span>
      <span className="text-sm leading-relaxed font-normal text-muted-foreground">
        {type.description}
      </span>
    </Button>
  );
}

export default function ErrandsPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const selected = findErrandType(params.get("type")) ?? errandTypes[0];
  const types = errandTypes.filter((type) =>
    `${type.title} ${type.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const requestHeading = useRef<HTMLHeadingElement>(null);
  function choose(type: ErrandType) {
    const next = new URLSearchParams(params);
    next.set("type", type.id);
    setParams(next, { preventScrollReset: true });
    requestAnimationFrame(() => {
      requestHeading.current?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      requestHeading.current?.focus({ preventScroll: true });
    });
  }
  return (
    <>
      <CatalogueHero
        title="Hire a tasker"
        description="A helping hand for the everyday errands that keep your neighbourhood moving."
      />
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-10">
        <section className="grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="p-5 sm:p-8">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Everyday help, closer to home
            </p>
            <h2 className="mt-3 max-w-xl font-heading text-3xl leading-tight font-bold sm:text-4xl">
              Your list. A local helping hand.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              A parcel to collect, laundry to drop off or a shopping list to
              bring home. Chiro is creating a way to ask people in your
              community for help with local errands, while opening up paid work
              opportunities close to where they live.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="touch">
                <Link
                  to={{ search: params.toString(), hash: "#tasker-request" }}
                >
                  Describe your errand <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="touch">
                <Link
                  to={{ search: params.toString(), hash: "#become-tasker" }}
                >
                  Want to become a tasker?
                </Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Request preview available below. Live hiring and tasker
              registration are not open yet.
            </p>
          </div>
          <div className="relative min-h-64 bg-secondary">
            <img
              src="/cta-tasker.webp"
              alt="A person representing community taskers"
              width={519}
              height={692}
              className="absolute inset-0 h-full w-full object-contain object-bottom"
            />
          </div>
        </section>
        <section aria-labelledby="errand-types-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="errand-types-heading"
                className="font-heading text-2xl font-bold"
              >
                What can we help you with?
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {query
                  ? `Errand types matching “${query}”`
                  : "Choose a starting point, then tell us the details."}
              </p>
            </div>
            {query && (
              <Button
                variant="outline"
                size="touch"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete("q");
                  setParams(next, { preventScrollReset: true });
                }}
              >
                Clear search
              </Button>
            )}
          </div>
          {types.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {types.map((type) => (
                <ErrandTypeCard
                  key={type.id}
                  type={type}
                  selected={selected.id === type.id}
                  onSelect={() => choose(type)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border bg-card p-6">
              <h3 className="font-heading text-lg font-bold">
                No matching errand types
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Clear the search to browse all types, or describe another local
                errand in the request form.
              </p>
            </div>
          )}
        </section>
        <section aria-labelledby="errand-how-heading">
          <h2
            id="errand-how-heading"
            className="font-heading text-2xl font-bold"
          >
            From your to-do list to done
          </h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Describe the errand",
                text: "Tell us what needs doing, where it starts and ends, and when you need help.",
                icon: ClipboardList,
              },
              {
                title: "2. Agree the details",
                text: "The tasker and you agree the scope, timing and fee before work starts. Purchases are accounted for separately.",
                icon: Handshake,
              },
              {
                title: "3. Arrange the handover",
                text: "Agree collection and delivery details so everyone knows what is being handed over and where.",
                icon: Package,
              },
            ].map(({ title, text, icon: Icon }) => (
              <li key={title} className="rounded-xl border bg-card p-5">
                <Icon aria-hidden="true" className="mb-3 size-6 text-primary" />
                <h3 className="font-heading text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted-foreground">
            This is the intended journey. The current page lets you prepare and
            review the request.
          </p>
        </section>
        <section aria-labelledby="tasker-request" className="space-y-5">
          <div>
            <h2
              id="tasker-request"
              ref={requestHeading}
              tabIndex={-1}
              className="scroll-mt-28 font-heading text-2xl font-bold outline-none"
            >
              Describe your errand
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Selected: {selected.title}. Choose a different type above at any
              time.
            </p>
          </div>
          <ErrandRequestForm typeId={selected.id} />
        </section>
        <section
          id="become-tasker"
          aria-labelledby="become-tasker-heading"
          className="scroll-mt-28 rounded-2xl bg-secondary p-5 sm:p-8"
        >
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Work within your community
          </p>
          <h2
            id="become-tasker-heading"
            className="mt-3 font-heading text-2xl font-bold sm:text-3xl"
          >
            Turn local knowledge into opportunity.
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Know the shops, streets and collection points around you? Chiro's
            tasker model is intended to help people, including young community
            members, find paid errands near home. This is a separate path from
            hiring someone for your own task.
          </p>
          <p className="mt-4 text-sm font-semibold">
            Tasker applications are not open yet.
          </p>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Application requirements, onboarding and task assignment will be
            published here once the team confirms the process. We are not
            collecting applications or promising jobs or earnings through this
            preview.
          </p>
        </section>
        <section aria-labelledby="errand-faq-heading">
          <h2
            id="errand-faq-heading"
            className="font-heading text-2xl font-bold"
          >
            Before you ask for a hand
          </h2>
          <div className="mt-4 divide-y rounded-xl border bg-card px-5">
            {[
              {
                question: "How is this different from booking a service?",
                answer:
                  "A tasker helps you carry out an errand, such as taking laundry to a cleaner. The cleaning itself is a service offered by that business. Find services is the place to browse those providers.",
              },
              {
                question: "Is the cost of shopping included in the tasker fee?",
                answer:
                  "Keep them separate. Your shopping costs, transport or other expenses and the tasker's fee need to be made clear before you agree to the errand. The optional budget here is guidance for the tasker fee only.",
              },
              {
                question: "Can I hire someone immediately?",
                answer:
                  "Not in this preview. You can describe and review an errand, but no request is sent and no tasker is reserved. Live request handling, assignment and progress updates still need backend integration.",
              },
            ].map(({ question, answer }) => (
              <details key={question} className="py-4">
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
                  {question}
                </summary>
                <p className="pb-2 text-sm leading-relaxed text-muted-foreground">
                  {answer}
                </p>
              </details>
            ))}
          </div>
          <Button
            asChild
            variant="ghost"
            size="touch"
            className="mt-3 h-auto min-h-11 max-w-full text-left whitespace-normal"
          >
            <Link to="/services">
              Looking for laundry, repairs or cleaning? Find services{" "}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </div>
    </>
  );
}
