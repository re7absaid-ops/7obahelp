import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";
import AuthForm from "@/components/AuthForm";

export default function Signup({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  return <AuthShell lang={params.lang}><AuthForm lang={params.lang} mode="signup" /></AuthShell>;
}
