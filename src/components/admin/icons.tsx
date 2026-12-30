/** Line icons for the admin panel. Always next to a word, never alone. */
const PATHS = {
  home: "M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z",
  bookings: "M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 6v12",
  guests: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M15.5 9.5l2 2 3.5-4",
  interested: "M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z",
  events: "M5 6h14v14H5zM5 10.500h14M9 4v4M15 4v4",
  trips: "M3 19l6-11 4 7 2.500-4L21 19z",
  website: "M4 5h16v14H4zM4 9h16M8 13h8M8 16h5",
  photos: "M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.500h.01",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.500h.01",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100",
  open: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9",
  theme: "M20 14.200A7.800 7.800 0 0 1 9.800 4 7.900 7.900 0 1 0 20 14.200z",
  logout: "M10 5H5v14h5M14 8l4 4-4 4M18 12H9",
  add: "M12 5v14M5 12h14",
  done: "M5 12.500l4.500 4.500L19 7.500",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
};
export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}
