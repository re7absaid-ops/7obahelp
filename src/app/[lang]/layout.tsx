import ScrollTop from "@/components/ScrollTop";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { dict, isLang, LANGS } from "@/lib/i18n";
import "@fontsource-variable/readex-pro";
import "../globals.css";

export const metadata: Metadata = {
  title: "7oba | حُوبا",
  description: "Continuity companion",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "7oba", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#315B4B" };

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

const themeInit = `try{var t=localStorage.getItem('7oba-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({ children, params }: { children: React.ReactNode; params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  const d = dict[params.lang];
  return (
    <html lang={params.lang} dir={d.dir} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}<ScrollTop lang={params.lang} /></body>
    </html>
  );
}
