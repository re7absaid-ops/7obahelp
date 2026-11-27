import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";
import ForgotForm from "@/components/ForgotForm";

export default function Page({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  return <AuthShell lang={params.lang}><ForgotForm lang={params.lang} /></AuthShell>;
}
