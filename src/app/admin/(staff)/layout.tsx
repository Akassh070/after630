import AdminNav from "@/components/admin/AdminNav";
import styles from "@/components/admin/admin.module.css";
import { requireStaff } from "@/lib/admin/auth";

/** For helpers too. Never pass phone numbers, money or booking IDs (they open the payment page) to these pages. */
export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { session } = await requireStaff();
  return (
    <div className={styles.panel}>
      <AdminNav role={session.role} user={session.user} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
