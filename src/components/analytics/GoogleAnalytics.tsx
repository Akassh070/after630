"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { contactMethodForHref, isPrivatePath } from "@/lib/meta-pixel";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Google Analytics 4 via gtag.js, loaded only when a Measurement ID is set
 * (src/content/site.ts → googleAnalyticsId). Page views, including client-side
 * navigations, come from GA4's Enhanced Measurement ("page changes based on
 * browser history events", on by default), so this doesn't send them by hand.
 * A WhatsApp link click is sent as GA4's recommended `generate_lead` event:
 * mark it as a Key event in GA to count enquiries.
 */
export default function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  // A booking page's address opens that booking, so it's never sent to Google.
  return isPrivatePath(usePathname()) ? null : <Analytics measurementId={measurementId} />;
}

function Analytics({ measurementId }: { measurementId: string }) {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.("a");
      const method = contactMethodForHref(link?.getAttribute("href"));
      if (method && window.gtag) {
        window.gtag("event", "generate_lead", { method, page_path: window.location.pathname });
      }
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return (
    <>
      <Script
        id="ga4-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${measurementId}');`}
      </Script>
    </>
  );
}
