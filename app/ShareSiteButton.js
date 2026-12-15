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
    <button
      type="button"
      onClick={shareSite}
      aria-label="Share Videa website"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        padding: "8px 12px",
        border: "1px solid rgba(177, 110, 255, .35)",
        borderRadius: 999,
        background: "rgba(126, 48, 210, .14)",
        color: "#d9b7ff",
        font: "inherit",
        fontWeight: 700,
        cursor: "pointer",
        whiteSpace: "nowrap"
      }}
    >
      {copied ? <Check size={15} aria-hidden="true" /> : (typeof navigator !== "undefined" && navigator.share ? <Share2 size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />)}
      {copied ? "Link copied" : "Share Videa"}
    </button>
  );
}
