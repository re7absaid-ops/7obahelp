import { setUsername } from "@/app/[lang]/app/actions";
import { dict, type Lang } from "@/lib/i18n";

export default function UsernameForm({ lang }: { lang: Lang }) {
  const d = dict[lang];
  return (
    <form action={setUsername} className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
      <input type="hidden" name="lang" value={lang} />
      <div className="min-w-0 flex-1" style={{ flexBasis: 240 }}>
        <label htmlFor="uname" className="mb-1.5 block text-sm font-bold">{d.app.setName}</label>
        <input id="uname" name="name" className="field" maxLength={40} required placeholder={d.form.namePh} autoComplete="nickname" />
      </div>
      <button className="btn btn-primary" type="submit">{d.app.setNameSave}</button>
    </form>
  );
}
