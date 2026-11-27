import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";
import ConfirmClient from "@/components/ConfirmClient";

export default function Page({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) notFound();
  return (
    <AuthShell lang={params.lang}>
      <Suspense fallback={null}><ConfirmClient lang={params.lang} /></Suspense>
    </AuthShell>
  );
}
