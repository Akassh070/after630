import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import styles from "@/components/admin/admin.module.css";
import { getSession } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if ((await getSession())?.role === "owner") redirect("/admin");
  return (
    <main className={styles.login}>
      <h1>After630 admin</h1>
      <LoginForm />
    </main>
  );
}
