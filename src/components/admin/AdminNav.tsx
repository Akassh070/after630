"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/admin/actions";
import ThemeToggle from "@/components/theme/ThemeToggle";
import styles from "./admin.module.css";

const LINKS = [["/admin/events", "Events"], ["/admin/photos", "Photos"], ["/admin/settings", "Settings"]];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <header className={styles.nav}>
      <nav aria-label="Admin">
        {LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>{name}</Link>)}
      </nav>
      <div>
        <ThemeToggle />
        <a href="/" target="_blank" rel="noopener">Website ↗</a>
        <form action={logout}><button type="submit">Log out</button></form>
      </div>
    </header>
  );
}
