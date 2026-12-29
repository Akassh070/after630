/**
 * Primary navigation: the one set of links used on every page.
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
