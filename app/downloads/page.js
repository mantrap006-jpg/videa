import DownloadsClient from "./DownloadsClient";

export const metadata = {
  title: "My Downloads | Videa",
  description: "Watch your saved Videa movies offline in this browser.",
  robots: { index: false, follow: false }
};

export default function DownloadsPage() {
  return <DownloadsClient />;
}
