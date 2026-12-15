"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;

    let disposed = false;
    let registrationPromise = null;

    const register = async () => {
      if (disposed || !navigator.onLine || registrationPromise) return registrationPromise;

      registrationPromise = navigator.serviceWorker
        .register("/sw.js", {
          scope: "/",
          updateViaCache: "none"
        })
        .then(async (registration) => {
          if (!disposed) await registration.update().catch(() => {});
          return registration;
        })
        .catch((error) => {
          if (!disposed) {
            console.error("Videa service worker registration failed:", error);
          }
          return null;
        })
        .finally(() => {
          registrationPromise = null;
        });

      return registrationPromise;
    };

    void register();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void register();
    };

    window.addEventListener("online", register);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposed = true;
      window.removeEventListener("online", register);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return null;
}
