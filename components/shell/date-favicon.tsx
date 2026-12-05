"use client";

import { useEffect } from "react";
import { DEFAULT_COMPANY_TIME_ZONE, todayInZone } from "@/lib/domain/dates";

/**
 * The tab icon shows today's date on the grainy navy haze, like a desk calendar (owner, 5 Dec,
 * check 39). The static haze icon (app/icon.svg, app/favicon.ico) stays as the fallback. The day
 * is the company's day, and the icon changes when the date does.
 */
export function dateIconSvg(day: number): string {
  // Sharp at 16 px: a deep navy square with one crisp light corner, and a large, heavy white number.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B58B8"/><stop offset=".45" stop-color="#1D3585"/><stop offset="1" stop-color="#0C1A48"/></linearGradient><radialGradient id="b" cx="18%" cy="12%" r="55%"><stop offset="0" stop-color="#9FB2F0" stop-opacity=".55"/><stop offset="1" stop-color="#9FB2F0" stop-opacity="0"/></radialGradient></defs><rect width="64" height="64" rx="14" fill="url(#h)"/><rect width="64" height="64" rx="14" fill="url(#b)"/><text x="32" y="34" text-anchor="middle" dominant-baseline="central" font-family="Inter,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-weight="800" font-size="${day > 9 ? 46 : 52}" letter-spacing="${day > 9 ? -3 : 0}" fill="#fff">${day}</text></svg>`;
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
