import "server-only";
import { revalidatePath } from "next/cache";

/** Rebuilds every public page on its next visit: the header, homepage, lists and link previews all show events. */
export function refreshSite() {
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
}
