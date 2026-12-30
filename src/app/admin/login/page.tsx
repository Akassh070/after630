import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import styles from "@/components/admin/admin.module.css";
import { getSession } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  return (
    <main className={styles.loginPage}><div className={styles.login}>
      <div className={styles.top}><p className={styles.brand}>After630<span>Admin</span></p><h1>Log in</h1><p className={styles.hint}>For the After630 team.</p></div>
      <LoginForm />
    </div></main>
  );
}
