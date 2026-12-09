import LibraryClient from "./LibraryClient";

export const metadata = {
  title: "My Library | Videa",
  description: "Your saved Rwandan movies and series on Videa.",
  robots: { index: false, follow: false }
};

export default function LibraryPage() {
  return <LibraryClient />;
}
