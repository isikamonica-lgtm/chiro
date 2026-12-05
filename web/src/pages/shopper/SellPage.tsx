import { Link } from "react-router";
import {
  ArrowRight,
  ClipboardList,
  MapPin,
  PackageCheck,
  Store,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CatalogueHero } from "@/components/shared/CatalogueLayout";
import { SellerApplication } from "./SellerApplication";

export default function SellPage() {
  return (
    <>
      <CatalogueHero
        title="Sell on Chiro"
        description="Give your neighbourhood another way to find your business."
      />
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-10">
        <section className="grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="p-5 sm:p-8">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Your business belongs in the neighbourhood
            </p>
            <h2 className="mt-3 max-w-xl font-heading text-3xl leading-tight font-bold sm:text-4xl">
              You know your customers. Help more of them find you.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Your shop already plays a part in everyday life around you. Chiro
              gives local businesses a place to introduce themselves and, once
              approved, put their products in front of people looking nearby.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="touch">
                <Link to="#seller-application">
                  Apply or check your status <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="touch">
                <Link to="#seller-how-it-works">How it works</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Every application is reviewed. Creating an account does not
              automatically approve a business.
            </p>
          </div>
          <div className="relative min-h-64 bg-secondary">
            <img
              src="/cta-vendor.webp"
              alt="A shop owner representing neighbourhood businesses"
              width={519}
              height={692}
              className="absolute inset-0 h-full w-full object-contain object-bottom"
            />
          </div>
        </section>
        <section aria-labelledby="seller-benefits-heading">
          <h2
            id="seller-benefits-heading"
            className="font-heading text-2xl font-bold"
          >
            A place for the businesses we rely on
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "Be easier to discover",
                description:
                  "Introduce your business and what you offer, so people around you can look beyond the shops they already know.",
                icon: MapPin,
              },
              {
                title: "Put a person behind the shop",
                description:
                  "Bring the familiar face, local knowledge and story of your business into the online shopping experience.",
                icon: Users,
              },
              {
                title: "Keep your listings clear",
                description:
                  "Use your seller workspace to organise product details, availability and pricing once your business is approved.",
                icon: Store,
              },
            ].map(({ title, description, icon: Icon }) => (
              <article key={title} className="rounded-xl border bg-card p-5">
                <Icon aria-hidden="true" className="mb-4 size-7 text-primary" />
                <h3 className="font-heading text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>
        <section
          id="seller-how-it-works"
          aria-labelledby="seller-steps-heading"
          className="scroll-mt-28"
        >
          <h2
            id="seller-steps-heading"
            className="font-heading text-2xl font-bold"
          >
            From local business to Chiro seller
          </h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Tell us about your business",
                text: "Sign in and share your business name, contact details and shop location. Explain what you plan to offer.",
                icon: ClipboardList,
              },
              {
                title: "2. Wait for the review",
                text: "An administrator reviews your application. Return here to see whether it is pending, approved or rejected, including any review note.",
                icon: Users,
              },
              {
                title: "3. Prepare your listings",
                text: "After approval, open your seller workspace and add your products with accurate prices, availability and fulfilment details.",
                icon: PackageCheck,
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
        </section>
        <section
          id="seller-application"
          aria-labelledby="seller-application-heading"
          className="scroll-mt-28 space-y-5"
        >
          <div>
            <h2
              id="seller-application-heading"
              className="font-heading text-2xl font-bold"
            >
              Your seller application
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Start an application or check the one attached to your Chiro
              account.
            </p>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <SellerApplication />
            <aside className="space-y-4 rounded-xl bg-forest p-5 text-market-paper lg:sticky lg:top-24">
              <Store aria-hidden="true" className="size-7" />
              <h3 className="font-heading text-xl font-bold">
                Have these details ready
              </h3>
              <ul className="space-y-3 text-sm text-market-paper/90">
                <li>The name customers know your business by.</li>
                <li>A phone number you use for the business.</li>
                <li>The neighbourhood and exact shop location.</li>
                <li>A short description of what you offer.</li>
              </ul>
              <p className="border-t border-white/20 pt-4 text-xs leading-relaxed text-market-paper/80">
                Use GPS only when you are at your business. If you apply from
                somewhere else, enter the shop's coordinates manually.
              </p>
            </aside>
          </div>
        </section>
        <section aria-labelledby="seller-faq-heading">
          <h2
            id="seller-faq-heading"
            className="font-heading text-2xl font-bold"
          >
            Before you apply
          </h2>
          <div className="mt-4 divide-y rounded-xl border bg-card px-5">
            {[
              {
                question: "Is Chiro only for grocery shops?",
                answer:
                  "No. Chiro is intended for the range of goods and services a community uses, including household supplies, electronics, clothing and local services. Explain what your business offers in your application.",
              },
              {
                question: "Can I publish a service listing now?",
                answer:
                  "Service-provider publishing is still being prepared. You can describe your business here, but submitting a seller application does not publish a service listing.",
              },
              {
                question: "Does applying immediately put my business online?",
                answer:
                  "No. Your application must be reviewed and approved before you can publish products. Creating an account and submitting an application are separate from approval.",
              },
              {
                question: "Where do I find my application later?",
                answer:
                  "Sign in to the same account and return to Sell on Chiro. This section will show your application status. Select Check for updates to request the latest status.",
              },
              {
                question: "Can I edit or resend a rejected application?",
                answer:
                  "Not through this page yet. A review note can explain the decision, but online application editing and resubmission are not available. Submitting again will not replace your existing application.",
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
        </section>
      </div>
    </>
  );
}
