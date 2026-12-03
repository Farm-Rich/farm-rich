"use client";

import { useState } from "react";
import { BadgeCheck, Pause, Play, Quote, Star } from "lucide-react";

interface TestimonialItem {
  id: string;
  neighborhood: string;
  planBadge: string;
  quote: string;
  author: string;
  initials: string;
  avatarBg: string;
  boxLabel: string;
}

const ABUJA_TESTIMONIALS: TestimonialItem[] = [
  {
    id: "t-maitama",
    neighborhood: "Maitama, Abuja",
    planBadge: "4-Week Subscriber",
    quote:
      "The Ready-to-Cook Prep Veggies box has saved my Saturday mornings completely. The Ugu and Waterleaf arrive cleanly washed, finely shredded, and crisp without any sand or wilting.",
    author: "Mrs. Amina Okafor",
    initials: "AO",
    avatarBg: "bg-farm-forest text-farm-cream",
    boxLabel: "Prep Veggies & Fruit Combo (FM3)",
  },
  {
    id: "t-wuse2",
    neighborhood: "Wuse II, Abuja",
    planBadge: "Monthly Plan",
    quote:
      "What sold me is knowing the exact price for all four Saturdays upfront. Even when tomato and tatashe prices jumped at Wuse market, my subscription rate stayed completely locked.",
    author: "Chinedu Eze",
    initials: "CE",
    avatarBg: "bg-farm-emerald text-white",
    boxLabel: "Fresh Salad, Stew & Stir-Fry (FM2)",
  },
  {
    id: "t-gwarinpa",
    neighborhood: "Gwarinpa, Abuja",
    planBadge: "Gifting Subscription",
    quote:
      "I set up a 4-week Leafy Greens & Fruit delivery for my parents in Gwarinpa. The rider arrives right inside the 8 AM to 12 PM morning slot every single week without fail.",
    author: "Zainab Bello",
    initials: "ZB",
    avatarBg: "bg-farm-turmeric text-farm-deep",
    boxLabel: "Nigerian Leafy Greens (FM1)",
  },
  {
    id: "t-asokoro",
    neighborhood: "Asokoro, Abuja",
    planBadge: "4-Week Subscriber",
    quote:
      "One Saturday fresh okro did not pass their morning quality check, and their Abuja hub called me right away before packing instead of sneaking in a substitute. That honesty earned my trust.",
    author: "Dr. Tunde Adebayo",
    initials: "TA",
    avatarBg: "bg-farm-deep text-farm-turmeric",
    boxLabel: "One-Soup Wonder Essentials (FM4)",
  },
  {
    id: "t-jabi",
    neighborhood: "Jabi, Abuja",
    planBadge: "Monthly Plan",
    quote:
      "Adding chopped Ugu for all 4 weeks and sweet pineapples for Week 1 only is genius. No more wasted food in the fridge, and the Saturday morning drop fits our family rhythm.",
    author: "Ngozi Nwosu",
    initials: "NN",
    avatarBg: "bg-farm-sage text-white",
    boxLabel: "Fresh Salad, Stew & Stir-Fry (FM2)",
  },
  {
    id: "t-lugbe",
    neighborhood: "Lugbe, Abuja",
    planBadge: "4-Week Subscriber",
    quote:
      "Because they cap slots per Abuja zone, the rider actually calls at the estate gate inside the promised window. Everything arrives cold-free, fresh, and sealed neatly.",
    author: "Sadiq Mohammed",
    initials: "SM",
    avatarBg: "bg-farm-forest text-farm-turmeric",
    boxLabel: "Prep Veggies & Fruit Combo (FM3)",
  },
];

function TestimonialCard({ item }: { item: TestimonialItem }) {
  return (
    <article className="w-[320px] sm:w-[370px] shrink-0 bg-white rounded-3xl p-6 sm:p-7 border border-farm-border shadow-editorial hover:-translate-y-1 hover:border-farm-sage hover:shadow-lg transition-all duration-300 flex flex-col justify-between gap-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-farm-mist text-farm-forest text-xs font-bold">
            {item.neighborhood}
          </span>
          <span className="text-[11px] font-bold text-farm-emerald">
            {item.planBadge}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-0.5 text-farm-turmeric" aria-label="5 out of 5 stars">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className="w-3.5 h-3.5 fill-farm-turmeric text-farm-turmeric"
              />
            ))}
          </div>
          <Quote className="w-5 h-5 text-farm-sage/30" aria-hidden="true" />
        </div>

        <p className="text-sm text-farm-charcoal leading-relaxed">
          &ldquo;{item.quote}&rdquo;
        </p>
      </div>

      <div className="pt-4 border-t border-farm-border/70 flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-full ${item.avatarBg} font-serif font-bold flex items-center justify-center text-sm shrink-0`}
        >
          {item.initials}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-farm-forest truncate">
              {item.author}
            </p>
            <BadgeCheck
              className="w-4 h-4 text-farm-emerald shrink-0"
              aria-label="Verified Abuja Subscriber"
            />
          </div>
          <p className="text-xs text-farm-slate truncate">{item.boxLabel}</p>
        </div>
      </div>
    </article>
  );
}

export function TestimonialsMarquee() {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-farm-sage">
            Abuja Household Voices
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-farm-forest mt-1.5 leading-tight">
            Trusted across Maitama, Wuse II, Gwarinpa &amp; beyond.
          </h3>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-forest shadow-2xs">
            <Star className="w-3.5 h-3.5 fill-farm-turmeric text-farm-turmeric" />
            <span>4.9 / 5</span>
            <span className="text-farm-slate font-medium">Abuja Rating</span>
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={
              isPaused ? "Resume testimonials scroll" : "Pause testimonials scroll"
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-forest hover:border-farm-sage transition-colors shadow-2xs"
          >
            {isPaused ? (
              <>
                <Play className="w-3.5 h-3.5 text-farm-emerald" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-farm-emerald" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Seamless Moving Marquee with Soft Edge Fades */}
      <div className="farm-marquee-wrapper relative -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 overflow-hidden py-2">
        {/* Left & Right Editorial Fade Masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-farm-cream via-farm-cream/80 to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-farm-cream via-farm-cream/80 to-transparent z-10"
        />

        <div
          className={`farm-marquee-track ${isPaused ? "farm-marquee-paused" : ""}`}
        >
          {/* Track 1 */}
          <div className="flex items-stretch gap-5 sm:gap-6 pr-5 sm:pr-6">
            {ABUJA_TESTIMONIALS.map((item) => (
              <TestimonialCard key={`a-${item.id}`} item={item} />
            ))}
          </div>

          {/* Track 2 (Duplicate for Seamless Loop) */}
          <div
            className="flex items-stretch gap-5 sm:gap-6 pr-5 sm:pr-6"
            aria-hidden="true"
          >
            {ABUJA_TESTIMONIALS.map((item) => (
              <TestimonialCard key={`b-${item.id}`} item={item} />
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-farm-slate">
        Hover any story to pause &bull; All reviews come from scheduled Abuja
        weekly &amp; 4-week subscribers.
      </p>
    </div>
  );
}
