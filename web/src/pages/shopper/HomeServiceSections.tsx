import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { FeaturedCarousel } from "@/components/shared/FeaturedCarousel";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { TaskerCard } from "@/components/shared/TaskerCard";
import { sampleServices } from "@/features/shopper/services";
import { sampleTaskers } from "@/features/shopper/taskers";

const featuredServices = sampleServices.slice(0, 10);

export function HomeServiceSections() {
  return (
    <div className="mt-10 space-y-4 sm:mt-14 sm:space-y-6">
      <FeaturedCarousel
        title="Featured services"
        items={featuredServices}
        tone="forest"
        itemLabel="service"
        headingLevel={2}
        description="Sample services: laundry, repairs and home care from the community."
        action={
          <Button
            asChild
            variant="marketplace-inverse"
            size="touch"
            className="shrink-0 rounded-full"
          >
            <Link to="/services">
              View all services{" "}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        }
        renderItem={(service, duplicate) => (
          <ServiceCard
            service={service}
            actionTabIndex={duplicate ? -1 : undefined}
          />
        )}
      />
      <FeaturedCarousel
        title="Our taskers"
        items={sampleTaskers}
        tone="clay"
        itemLabel="tasker"
        headingLevel={2}
        description="Sample community profiles for shopping, pickups and everyday errands. Tasker booking is not yet available."
        action={
          <Button
            asChild
            variant="marketplace-inverse"
            size="touch"
            className="shrink-0 rounded-full"
          >
            <Link to="/errands">
              Find errand help{" "}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        }
        renderItem={(tasker, duplicate) => (
          <TaskerCard
            tasker={tasker}
            actionTabIndex={duplicate ? -1 : undefined}
          />
        )}
      />
    </div>
  );
}
