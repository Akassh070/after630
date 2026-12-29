import AdminNav from "@/components/admin/AdminNav";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return (
    <div className={styles.panel}>
      <AdminNav role="owner" />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
