"use client";

import { useEffect } from "react";
import { DEFAULT_COMPANY_TIME_ZONE, todayInZone } from "@/lib/domain/dates";

/**
 * The tab icon shows today's date on the grainy navy haze, like a desk calendar (owner, 5 Dec,
 * check 39). The static haze icon (app/icon.svg, app/favicon.ico) stays as the fallback. The day
 * is the company's day, and the icon changes when the date does.
 */
export function dateIconSvg(day: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="h" cx="28%" cy="18%" r="100%"><stop offset="0" stop-color="#5C76CC"/><stop offset=".3" stop-color="#25409A"/><stop offset=".62" stop-color="#162B70"/><stop offset="1" stop-color="#0A1538"/></radialGradient><radialGradient id="b" cx="30%" cy="22%" r="45%"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#C9D4F7" stop-opacity="0"/></radialGradient></defs><rect width="64" height="64" rx="15" fill="url(#h)"/><rect width="64" height="64" rx="15" fill="url(#b)"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="${day > 9 ? 40 : 44}" letter-spacing="-1.5" fill="#fff">${day}</text></svg>`;
}

function companyDay(): number {
  // todayInZone gives the company's date as YYYY-MM-DD; the icon needs only the day.
  return Number(todayInZone(DEFAULT_COMPANY_TIME_ZONE, new Date()).slice(8, 10));
}

export function DateFavicon() {
  useEffect(() => {
    let shown = 0;
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.setAttribute("sizes", "any");
    link.dataset.phDateIcon = "";
    const update = () => {
      const day = companyDay();
      if (day === shown) return;
      shown = day;
      link.href = `data:image/svg+xml,${encodeURIComponent(dateIconSvg(day))}`;
      // Last in <head>, so the browser picks it over the static icons.
      document.head.appendChild(link);
    };
    update();
    // Next adds its own icon links to <head> after hydration and on navigation; keep ours last.
    const keepLast = new MutationObserver(() => {
      const icons = document.head.querySelectorAll('link[rel~="icon"]');
      if (icons[icons.length - 1] !== link) document.head.appendChild(link);
    });
    keepLast.observe(document.head, { childList: true });
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      keepLast.disconnect();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      link.remove();
    };
  }, []);
  return null;
}
