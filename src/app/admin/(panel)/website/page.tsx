import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteEditor from "@/components/admin/SiteEditor";
import { requireOwner } from "@/lib/admin/auth";
import { draftProps } from "@/lib/admin/draft-props";
import { serverInstagram, serverWhatsapp } from "@/lib/config";
import { siteStore } from "@/lib/site/store";

export const metadata: Metadata = { title: "Website text" };

export default async function WebsiteAdminPage() {
  const { db } = await requireOwner();
  await siteStore.ensure(db);
  const doc = await siteStore.get(db, "site");
  if (!doc) notFound();
  return (
    <SiteEditor
      key={doc.rev}
      {...await draftProps(db, siteStore, doc)}
      liveNumber={doc.live?.whatsappNumber ?? ""}
      setOnServer={{ whatsapp: Boolean(serverWhatsapp), instagram: Boolean(serverInstagram) }}
    />
  );
}
