"use client";

/* Sends one anonymous page-view beacon per page change (skipped for /admin,
   which the /api/track route also filters server-side). */

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    // AI assistants (ChatGPT…) tag their links with utm_source — keep it, the referrer is often hidden.
    const utm = new URLSearchParams(window.location.search).get("utm_source") ?? "";
    const payload = JSON.stringify({ path: pathname, referrer: document.referrer || "", utm });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
      } else {
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      /* analytics must never break the page */
    }
  }, [pathname]);

  return null;
}
