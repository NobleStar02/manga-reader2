import type { Metadata } from "next";
import LibraryList from "@/components/library/LibraryList";

export const metadata: Metadata = {
  title: "Kütüphanem",
  description: "Okumaya devam ettiğiniz seriler ve kaldığınız yerler.",
};

export default function LibraryPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <LibraryList />
    </main>
  );
}
