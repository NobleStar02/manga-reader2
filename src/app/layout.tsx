import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import HeaderAccount, { HeaderAccountFallback } from "@/components/layout/HeaderAccount";
import { Announcement, MaintenanceGate } from "@/components/layout/SiteStatus";
import { THEME_SCRIPT } from "@/components/layout/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    template: "%s · Manga Okuyucu",
    default: "Manga Okuyucu",
  },
  description: "Telifsiz örnek mangaları tarayıcıda okuyun; kaldığınız yeri otomatik hatırlar.",
};

// Oturum ve site ayarları istek anında okunur; bu yüzden ilgili parçalar <Suspense> içindedir
// ve sayfaların statik kabuğu bozulmaz. Bakım ekranı görünürse globals.css [data-site] bölümlerini gizler.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <Suspense fallback={null}>
          <MaintenanceGate />
        </Suspense>
        <div data-site="">
          <Suspense fallback={null}>
            <Announcement />
          </Suspense>
        </div>
        <div data-site="" className="sticky top-0 z-40">
          <Suspense fallback={null}>
            <SiteHeader
              account={
                <Suspense fallback={<HeaderAccountFallback />}>
                  <HeaderAccount />
                </Suspense>
              }
            />
          </Suspense>
        </div>
        <div data-site="" className="flex flex-1 flex-col">
          {children}
        </div>
        <div data-site="">
          <Suspense fallback={null}>
            <SiteFooter />
          </Suspense>
        </div>
      </body>
    </html>
  );
}
