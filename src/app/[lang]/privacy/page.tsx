import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import LegalPage from "@/components/LegalPage";

export default function Page({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  return <LegalPage lang={params.lang} kind="privacy" />;
}
