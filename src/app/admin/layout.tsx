import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · After630 admin" }, robots: { index: false, follow: false } };
// Always for the person who is logged in, never prerendered.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
