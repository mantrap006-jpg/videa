"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Megaphone, ShieldCheck, Sparkles } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [nextPath, setNextPath] = useState("");
  const [role, setRole] = useState("viewer");
  const [message, setMessage] = useState("");
  const [googleReady, setGoogleReady] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setMode(params.get("mode") === "signup" ? "signup" : "login");
    const requestedNext = params.get("next") || "";
    setNextPath(requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "");
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function redirectIfSignedIn() {
      try {
        const response = await fetch("/api/account", { cache: "no-store" });
        if (!response.ok || cancelled) return;
        const data = await response.json();
        if (!cancelled && data.user && data.user.status !== "suspended") {
          router.replace(nextPath || (data.user.role === "admin" ? "/admin" : data.user.role === "creator" ? "/creator" : "/videos"));
        }
      } catch {
        // If account status cannot be checked, leave the sign-in form available.
      }
    }
    redirectIfSignedIn();
    return () => { cancelled = true; };
  }, [router, nextPath]);

  const startGoogleAuthorization = () => {
    if (!googleReady || !googleClientId || !window.google?.accounts?.oauth2) {
      setMessage("Google authorization is still loading. Please try again.");
      return;
    }
    setMessage("");
    setGoogleLoading(true);
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: googleClientId,
      scope: "openid email profile",
      include_granted_scopes: true,
      callback: async (tokenResponse) => {
        if (tokenResponse?.error || !tokenResponse?.access_token) {
          setMessage(tokenResponse?.error_description || "Google authorization was cancelled. Please try again.");
          setGoogleLoading(false);
          return;
        }
        try {
          const res = await fetch("/api/auth/google", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accessToken: tokenResponse.access_token, role, mode })
          });
          const data = await res.json();
          if (!res.ok) {
            setMessage(data.error || "Google sign-in failed. Please try again.");
            setGoogleLoading(false);
            return;
          }
          const userRole = data.user?.role || "viewer";
          router.push(nextPath || (userRole === "admin" ? "/admin" : userRole === "creator" ? "/creator" : "/videos"));
          router.refresh();
        } catch {
          setMessage("Could not connect to Videa. Please try again.");
          setGoogleLoading(false);
        }
      },
      error_callback: (error) => {
        setMessage(error?.message || "Google authorization could not be opened. Please try again.");
        setGoogleLoading(false);
      }
    });
    tokenClient.requestAccessToken({ prompt: "" });
  };

  return (
    <section className="auth-page">
      <a href="/" className="auth-back-home"><ArrowLeft size={16} /> Back to home</a>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive"
        onLoad={() => setGoogleReady(true)}
        onError={() => setMessage("Google sign-in could not load. Check your internet connection and try again.")}
      />
      <div className="auth-shell">
        <div className="auth-copy">
          <div className="eyebrow"><Sparkles size={15} /> WELCOME TO VIDEA</div>
          <h2>{mode === "signup" ? "Your Videa journey starts here." : "Welcome back to Videa."}</h2>
          <p>{mode === "signup"
            ? "Create a free account with Google and choose whether you want to watch movies or publish movie listings."
            : "Continue securely with Google to discover and watch free movies."}</p>
          <div className="auth-benefits">
            <div><Eye size={18} /> Watch Rwandan movies for free</div>
            <div><Megaphone size={18} /> Submit YouTube movies as a creator</div>
            <div><ShieldCheck size={18} /> Secure Google sign-in</div>
          </div>
        </div>
        <div className="auth-card card">
          <div className="auth-tabs">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setMessage(""); }}>Log in</button>
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); }}>Create account</button>
          </div>
          <div className="auth-heading">
            <h3>{mode === "signup" ? "Create your account" : "Log in to Videa"}</h3>
            <p>Continue with Google. Watching movies is free for registered viewers.</p>
          </div>
          {mode === "signup" && <label className="auth-account-type">
            Account type
            <select value={role} onChange={event => setRole(event.target.value)}>
              <option value="viewer">Viewer — watch movies for free</option>
              <option value="creator">Creator — submit YouTube movies</option>
            </select>
          </label>}
          {googleClientId ? <>
            <button type="button" className="button auth-google-button" onClick={startGoogleAuthorization} disabled={!googleReady || googleLoading}>
              {googleLoading ? "Connecting to Google…" : mode === "signup" ? "Create account with Google" : "Continue with Google"}
            </button>
          </> : <div className="auth-google-missing" role="alert">
            <strong>Google sign-in needs setup</strong>
            <p>The site administrator must configure NEXT_PUBLIC_GOOGLE_CLIENT_ID in Vercel before accounts can be created or accessed.</p>
          </div>}
          {message && <p className="error" role="alert">{message}</p>}
          <div className="auth-switch muted">
            {mode === "signup" ? "Already have an account?" : "New to Videa?"}{" "}
            <button type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMessage(""); }}>
              {mode === "signup" ? "Log in with Google" : "Create account with Google"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
