/**
 * Unified primary navigation. The prototypes used a different link set on
 * almost every page (see handoff/ui/docs) — this is the single coherent set
 * used everywhere per the UX audit checklist ("Header/footer navigation
 * coherent across all pages").
 *
 * Community comes first: After630 is building it before running trips. The
 * header hides "Trips" while no trip is published and shows it again by itself.
 * There is no "Home" item; the logo links home on every page.
 */
export const primaryNav = [
  { label: "Community", href: "/events" },
  { label: "Trips", href: "/trips" },
  { label: "Our Story", href: "/about" },
  { label: "FAQs", href: "/faq" },
] as const;
