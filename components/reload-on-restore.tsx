"use client";

import { useEffect } from "react";

/** Reloads a page the browser restored with the Back button, so it never shows the previous person. */
export function ReloadOnRestore() {
  useEffect(() => {
    function reloadIfRestored(event: PageTransitionEvent) {
      if (event.persisted === true) window.location.reload();
    }
    window.addEventListener("pageshow", reloadIfRestored);
    return () => window.removeEventListener("pageshow", reloadIfRestored);
  }, []);

  return null;
}
