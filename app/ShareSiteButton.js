"use client";

import { useState } from "react";
import { Share2, Check, Copy } from "lucide-react";

export default function ShareSiteButton() {
  const [copied, setCopied] = useState(false);

  async function shareSite() {
    const shareData = {
      title: "Videa — Rwandan Movies & Kinyarwanda Cinema",
      text: "Discover Rwandan movies and enjoy local stories on Videa.",
      url: "https://videapro.site/"
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareData.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy the Videa website link:", shareData.url);
    }
  }

  return (
    <button type="button" className="videa-footer-share" onClick={shareSite} aria-label="Share Videa website">
      {copied ? <Check size={15} aria-hidden="true" /> : (typeof navigator !== "undefined" && navigator.share ? <Share2 size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />)}
      {copied ? "Link copied" : "Share Videa"}
    </button>
  );
}
