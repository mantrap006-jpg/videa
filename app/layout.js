import "./globals.css";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import User from "@/models/User";
import { connectDB } from "@/lib/mongodb";
import SiteHeader from "./SiteHeader";
import PWARegister from "./PWARegister";
import VisitorTracker from "./VisitorTracker";

const siteDescription = "Discover Rwandan movies, Kinyarwanda films and stories from local creators. Watch movies for free with a Videa account.";


export const metadata = {
  metadataBase: new URL("https://videapro.site"),
  title: { default: "Videa | Rwandan Movies & Kinyarwanda Cinema", template: "%s | Videa" },
  description: siteDescription,
  applicationName: "Videa",
  keywords: ["Videa", "Rwandan movies", "Rwanda films", "Kinyarwanda movies", "Rwandan cinema", "free movies Rwanda", "Rwandan filmmakers"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "https://videapro.site/", siteName: "Videa", title: "Videa | Rwandan Movies & Kinyarwanda Cinema", description: siteDescription, locale: "en_US" },
  twitter: { card: "summary_large_image", title: "Videa | Video Streaming, Discovery & Entertainment", description: siteDescription },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Videa" },
  icons: { icon: "/favicon.png", shortcut: "/favicon.png", apple: "/favicon.png" }
};


export const viewport = { themeColor: "#17052a" };
export const dynamic = "force-dynamic";


async function getNavigationUser() {
  try {
    const token = (await cookies()).get("videa_token")?.value;
    if (!token || !process.env.JWT_SECRET) return null;
    const session = jwt.verify(token, process.env.JWT_SECRET);
    if (!session?.sub) return null;
    await connectDB();
    const user = await User.findById(session.sub).select("name role points subscription").lean();
    return user ? { name: user.name, role: user.role, points: user.points || 0, subscription: user.subscription } : null;
  } catch { return null; }
}

export default async function RootLayout({ children }) {
  const user = await getNavigationUser();
  return (
    <html lang="en">
      <body>
        <style>{`body:has(.videa-loading) .footer { display: none !important; }`}</style>
        <SiteHeader user={user} />
        <main>{children}</main>
        <PWARegister />
        <VisitorTracker />
      </body>
    </html>
  );
}
