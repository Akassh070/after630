"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/admin/actions";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { Role } from "@/lib/admin/users";
import Icon, { type IconName } from "./icons";
import styles from "./admin.module.css";

const GROUPS: { name?: string; links: [string, string, IconName][] }[] = [
  { links: [["/admin", "Home", "home"]] },
  { name: "People", links: [["/admin/bookings", "Bookings", "bookings"], ["/admin/guests", "Guest list", "guests"], ["/admin/interested", "Interested people", "interested"]] },
  { name: "Website", links: [["/admin/events", "Events", "events"], ["/admin/trips", "Trips", "trips"], ["/admin/website", "Website text", "website"], ["/admin/photos", "Photos & videos", "photos"]] },
  { name: "More", links: [["/admin/help", "Help", "help"], ["/admin/settings", "Settings", "settings"]] },
];
const HELPER: typeof GROUPS = [{ links: [["/admin/guests", "Guest list", "guests"]] }];

/** A sidebar on laptops. On phones, a bar with a Menu button that opens the same list. */
export default function AdminNav({ role, user }: { role: Role; user: string }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [shownFor, setShownFor] = useState(pathname);
  const menuButton = useRef<HTMLButtonElement>(null);
  const groups = role === "owner" ? GROUPS : HELPER;
  const isHere = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  const here = groups.flatMap(({ links }) => links).find(([href]) => isHere(href))?.[1] ?? "Admin";

  // Another page was opened: close the menu.
  if (pathname !== shownFor) {
    setShownFor(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return <>
    <div className={styles.phoneBar}>
      <button ref={menuButton} type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}><Icon name={open ? "close" : "menu"} />{open ? "Close" : "Menu"}</button>
      <strong>{here}</strong>
    </div>
    {open && <div className={styles.shade} onClick={() => setOpen(false)} />}
    <aside id="admin-menu" className={`${styles.sidebar} ${open ? styles.sidebarOpen : ""}`}>
      <p className={styles.brand}>After630<span>Admin</span></p>
      <nav aria-label="Admin">
        {groups.map(({ name, links }) => (
          <div key={name ?? "home"}>
            {name && <h2>{name}</h2>}
            {links.map(([href, label, icon]) => <Link key={href} href={href} aria-current={isHere(href) ? "page" : undefined} onClick={() => setOpen(false)}><Icon name={icon} />{label}</Link>)}
          </div>
        ))}
      </nav>
      <div className={styles.sidebarEnd}>
        <a href="/" target="_blank" rel="noopener"><Icon name="open" />Open website</a>
        <button type="button" onClick={toggleTheme}><Icon name="theme" />{theme === "light" ? "Dark colours" : "Light colours"}</button>
        <form action={logout}><button type="submit"><Icon name="logout" />Log out</button></form>
        <p>Logged in as {user}</p>
      </div>
    </aside>
  </>;
}
