"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/admin/actions";
import ThemeToggle from "@/components/theme/ThemeToggle";
import type { Role } from "@/lib/admin/users";
import styles from "./admin.module.css";

const LINKS = [["/admin", "Home"], ["/admin/bookings", "Bookings"], ["/admin/guests", "Guest list"], ["/admin/events", "Events"], ["/admin/trips", "Trips"], ["/admin/website", "Website"], ["/admin/photos", "Photos"], ["/admin/settings", "Settings"]];

export default function AdminNav({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <header className={styles.nav}>
      <nav aria-label="Admin">
        {LINKS.filter(([href]) => role === "owner" || href === "/admin/guests").map(([href, name]) => <Link key={href} href={href} aria-current={(href === "/admin" ? pathname === href : pathname.startsWith(href)) ? "page" : undefined}>{name}</Link>)}
      </nav>
      <div>
        <ThemeToggle />
        <a href="/" target="_blank" rel="noopener">Open website ↗</a>
        <form action={logout}><button type="submit">Log out</button></form>
      </div>
    </header>
  );
}
