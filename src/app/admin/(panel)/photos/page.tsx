import type { Metadata } from "next";
import MediaLibrary from "@/components/admin/MediaLibrary";
import { requireOwner } from "@/lib/admin/auth";
import { listMedia } from "@/lib/admin/media";

export const metadata: Metadata = { title: "Photos & videos" };

export default async function PhotosAdminPage() {
  const { db } = await requireOwner();
  return <MediaLibrary first={await listMedia(db)} />;
}
