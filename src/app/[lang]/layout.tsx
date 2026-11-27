import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dict, isLang, LANGS } from "@/lib/i18n";
import "../globals.css";

export const metadata: Metadata = {
  title: "7oba | حُوبا",
  description: "Continuity companion",
};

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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Almarai:wght@400;700;800&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
