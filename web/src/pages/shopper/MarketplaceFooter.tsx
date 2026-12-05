import { ArrowUp, HandCoins, Smartphone } from "lucide-react";
import { Link, useMatch } from "react-router";

const footerGroups = [
  {
    title: "Explore",
    links: [
      { label: "Shop products", to: "/products" },
      { label: "Find services", to: "/services" },
      { label: "Hire a tasker", to: "/errands" },
      { label: "About Chiro", to: "#chiro-intro-title" },
    ],
  },
  {
    title: "Work with Chiro",
    links: [
      { label: "Sell on Chiro", to: "/sell" },
      { label: "Tasker opportunities", to: "/errands#become-tasker" },
    ],
  },
  {
    title: "Help & support",
    links: [
      { label: "Common questions", to: "#chiro-questions" },
      { label: "My orders", to: "/account/orders" },
      { label: "Delivery & pickup", to: "#nearby-shopping" },
      { label: "Contact support", to: "/help" },
    ],
  },
];

const footerLinkClass =
  "inline-flex min-h-11 w-fit items-center rounded-sm text-sm leading-snug underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5b69d]";
const copyrightYear = new Date().getFullYear();
const socialProfiles = [
  { name: "Instagram", logo: "/footer/instagram.svg" },
  { name: "Facebook", logo: "/footer/facebook.svg" },
  { name: "X", logo: "/footer/x.svg" },
  { name: "TikTok", logo: "/footer/tiktok.svg" },
  { name: "YouTube", logo: "/footer/youtube.svg" },
  { name: "LinkedIn", logo: "/footer/linkedin.svg" },
];
const paymentMethods = [
  { name: "M-Pesa", icon: Smartphone },
  { name: "Airtel Money", logo: "/footer/airtel-money.png" },
  { name: "Visa", logo: "/footer/visa.svg" },
  { name: "Mastercard", logo: "/footer/mastercard.svg" },
  { name: "Payment on delivery", icon: HandCoins },
];

export function MarketplaceFooter() {
  const isHome = useMatch("/") !== null;

  return (
    <footer className="border-t-[6px] border-forest bg-ink text-market-paper">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 py-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-12 lg:py-14">
          <div>
            <a
              href={isHome ? "#" : "/"}
              aria-label="Chiro home"
              className="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5b69d]"
            >
              <img
                src="/chiro-logo-reversed.svg"
                alt=""
                width="210"
                height="72"
                loading="lazy"
                className="h-auto w-52 sm:w-60"
              />
            </a>
            <p className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Your neighbourhood market.
            </p>
            <p className="mt-3 max-w-[39ch] text-sm leading-relaxed text-market-paper/80">
              Shop from local businesses, find nearby services, and get a hand
              with everyday errands.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-4 gap-y-6 border-t border-market-paper/20 pt-6 sm:grid-cols-3 lg:border-t-0 lg:pt-2"
          >
            {footerGroups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="font-heading font-semibold text-[#f5b69d]">
                  {title}
                </h2>
                <ul className="mt-2">
                  {links.map(({ label, to }) => (
                    <li key={label}>
                      {to.startsWith("#") ? (
                        <a
                          href={isHome ? to : `/${to}`}
                          className={footerLinkClass}
                        >
                          {label}
                        </a>
                      ) : (
                        <Link to={to} className={footerLinkClass}>
                          {label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="grid gap-5 border-t border-market-paper/20 py-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-12">
          <div>
            <h2 className="font-heading font-semibold text-[#f5b69d]">
              Follow Chiro
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {socialProfiles.map(({ name, logo }) => (
                <li
                  key={name}
                  className="grid size-10 place-items-center rounded-full border border-market-paper/25 bg-market-paper/5"
                >
                  <img
                    src={logo}
                    alt={name}
                    width="18"
                    height="18"
                    loading="lazy"
                    className="invert"
                  />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-heading font-semibold text-[#f5b69d]">
              Planned payment methods
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {paymentMethods.map(({ name, logo, icon: Icon }) => (
                <li
                  key={name}
                  className="flex min-h-11 min-w-16 items-center justify-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-ink"
                >
                  {Icon ? (
                    <>
                      <Icon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-forest"
                      />
                      {name}
                    </>
                  ) : (
                    <img
                      src={logo}
                      alt={name}
                      width="52"
                      height="32"
                      loading="lazy"
                      className="h-8 w-13 object-contain"
                    />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-market-paper/20 py-4">
          <p className="text-sm text-market-paper/80">
            © {copyrightYear} Chiro
          </p>
          <p className="order-last w-full text-sm leading-relaxed text-market-paper/80 lg:order-0 lg:w-auto">
            Privacy Notice, Terms of Use, and Returns &amp; Refunds policies in
            preparation.
          </p>
          <a
            href="#"
            className={`${footerLinkClass} gap-2`}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
                return;

              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Back to top{" "}
            <ArrowUp aria-hidden="true" className="size-4 text-[#f5b69d]" />
          </a>
        </div>
      </div>
    </footer>
  );
}
