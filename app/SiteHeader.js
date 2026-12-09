"use client";

import { usePathname } from "next/navigation";
import Navigation from "./Navigation";
import { Video, UserCircle, Clapperboard, LogOut, LogIn, UserPlus, ShieldCheck, Bell, Bookmark, Download } from "lucide-react";

const iconProps = { size: 16, strokeWidth: 2 };
const mobileIconProps = { size: 19, strokeWidth: 1.9 };

export default function SiteHeader({ user }) {
  const pathname = usePathname();
  if (pathname === "/login" || pathname === "/signup" || pathname === "/auth" || pathname === "/admin/login") return null;
  const isActive = (href) => pathname === href || pathname.startsWith(href + "/");
  const homeHref = user ? (user.role === "creator" ? "/creator" : "/videos") : "/";
  return <>
    <header className="topbar">
      <a href={homeHref} className="brand" aria-label="Videa home"><span className="brand-wordmark" aria-label="VIDEA"><span className="brand-v">V</span><span className="brand-rest">IDEA</span></span></a>
      <Navigation user={user}>
        <a href="/news" className={isActive("/news") ? "nav-active" : ""}><Bell {...iconProps}/> News</a>
        <a href="/videos"><Video {...iconProps}/> Movies</a>
        {user ? <>
          {user.role === "creator" && <a className="nav-admin" href="/creator"><Clapperboard {...iconProps}/> Creator Studio</a>}
          {user.role === "admin" && <a className="nav-admin" href="/admin"><ShieldCheck {...iconProps}/> Admin</a>}
          <a href="/library" className={isActive("/library") ? "nav-active" : ""}><Bookmark {...iconProps}/> My Library</a>
          <a href="/downloads" className={isActive("/downloads") ? "nav-active" : ""}><Download {...iconProps}/> My Downloads</a>
          <a href="/account"><UserCircle {...iconProps}/> Account</a>
          <a className="nav-logout" href="/api/auth/logout"><LogOut {...iconProps}/> Log out</a>
        </> : <>
          <a className="nav-login" href="/auth?mode=login"><LogIn {...iconProps}/> Sign In</a>
          <a className="nav-signup" href="/auth?mode=signup"><UserPlus {...iconProps}/> Join Videa</a>
        </>}
      </Navigation>
    </header>
    {user && <nav className={"mobile-bottom-nav"+(user.role==="creator"?" creator-bottom-nav":"")} aria-label="Mobile navigation">
      <a href="/news" className={isActive("/news")?"mobile-nav-item active":"mobile-nav-item"}><Bell {...mobileIconProps}/><span>News</span></a>
      <a href="/videos" className={isActive("/videos")?"mobile-nav-item active":"mobile-nav-item"}><Video {...mobileIconProps}/><span>Movies</span></a>
      {user.role==="creator"&&<a href="/creator" className={isActive("/creator")?"mobile-nav-item active":"mobile-nav-item"}><Clapperboard {...mobileIconProps}/><span>Studio</span></a>}
      {user.role==="admin"&&<a href="/admin" className={isActive("/admin")?"mobile-nav-item active":"mobile-nav-item"}><ShieldCheck {...mobileIconProps}/><span>Admin</span></a>}
      <a href="/library" className={isActive("/library")?"mobile-nav-item active":"mobile-nav-item"}><Bookmark {...mobileIconProps}/><span>Library</span></a>
      <a href="/downloads" className={isActive("/downloads")?"mobile-nav-item active":"mobile-nav-item"}><Download {...mobileIconProps}/><span>Downloads</span></a>
      <a href="/account" className={isActive("/account")?"mobile-nav-item active":"mobile-nav-item"}><UserCircle {...mobileIconProps}/><span>Account</span></a>
    </nav>}
  </>;
}
