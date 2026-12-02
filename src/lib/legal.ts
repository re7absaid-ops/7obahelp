import type { Lang } from "./i18n";
export type Section = { h: string; p: string[] };
export type LegalDoc = { title: string; updated: string; intro: string; sections: Section[] };

const UPDATED = "2026-12-02";

export const legal: Record<Lang, { privacy: LegalDoc; terms: LegalDoc }> = {
  ar: {
    privacy: {
      title: "سياسة الخصوصية", updated: UPDATED,
      intro: "حُوبا (7oba) تطبيق يساعدك على العودة إلى أهدافك بعد الانقطاع. نوضح هنا ما نحفظه، ولماذا، وكيف تتحكم فيه.",
      sections: [
        { h: "ما الذي نحفظه", p: ["بيانات الحساب: بريدك الإلكتروني واسمك واللغة والمنطقة الزمنية.", "ما تكتبه بنفسك: الأهداف والخطوات والملاحظات ومواعيدها، ورسائلك إلى الرفيق ورسائل الدعم.", "بيانات الإشعارات: اشتراك المتصفح أو الجهاز لإرسال التنبيهات، وسجل بسيط لما أُرسل."] },
        { h: "لماذا نستخدمها", p: ["لعرض أهدافك ومتابعتها، وإرسال التذكيرات التي طلبتها، وتقديم اقتراحات الرفيق وحوبتي، والرد على رسائل الدعم. لا نبيع بياناتك ولا نستخدمها للإعلانات."] },
        { h: "الجهات التي تعالج البيانات", p: ["Supabase لقاعدة البيانات وتسجيل الدخول، وVercel لاستضافة الموقع، وGoogle Gmail لإرسال رسائل التذكير بالبريد، وGoogle Gemini لتوليد ردود الرفيق واقتراحات حوبتي.", "عند استخدامك الرفيق أو حوبتي يُرسل نص رسالتك أو هدفك وخطواته إلى Gemini لتوليد الرد فقط. لا تكتب معلومات حساسة جدًا في هذه الخانات."] },
        { h: "مدة الحفظ وحذف حسابك", p: ["نحتفظ ببياناتك ما دام حسابك قائمًا. يمكنك حذف حسابك وكل بياناته نهائيًا في أي وقت من أسفل لوحتك، ولا يمكن التراجع عن ذلك."] },
        { h: "أمان بياناتك", p: ["نستخدم اتصالًا مشفرًا، وقواعد وصول تمنع أي مستخدم من رؤية بيانات غيره. لا يوجد نظام آمن بالكامل، فاختر كلمة مرور قوية."] },
        { h: "التواصل", p: ["لأي سؤال عن بياناتك أو طلب نسخة منها أو حذفها، راسلنا عبر صفحة الدعم أو على البريد المذكور فيها."] },
      ],
    },
    terms: {
      title: "شروط الاستخدام", updated: UPDATED,
      intro: "باستخدامك حُوبا فإنك توافق على الشروط التالية.",
      sections: [
        { h: "طبيعة الخدمة", p: ["حُوبا أداة للتنظيم والتحفيز. وهي ليست علاجًا نفسيًا ولا استشارة طبية أو قانونية أو مالية. اقتراحات الرفيق وحوبتي مولّدة بالذكاء الاصطناعي وقد تخطئ، فراجعها قبل الاعتماد عليها."] },
        { h: "حسابك", p: ["أنت مسؤول عن سرية كلمة المرور وعن ما يحدث في حسابك. استخدم بريدًا تملكه وبيانات صحيحة."] },
        { h: "الاستخدام المقبول", p: ["لا تستخدم الخدمة لأي نشاط مخالف للنظام، ولا لمحاولة اختراقها أو تعطيلها أو إساءة استخدامها."] },
        { h: "التذكيرات", p: ["نبذل جهدنا لإيصال التذكيرات في وقتها، لكنها قد تتأخر أو لا تصل بسبب المتصفح أو الجهاز أو الشبكة، فلا تعتمد عليها وحدها في أمور حرجة."] },
        { h: "التوفر والتغيير", p: ["نقدم الخدمة كما هي، وقد نحدّثها أو نغيّر ميزاتها أو نوقفها. وسنحدّث هذه الشروط عند الحاجة وننشر تاريخ آخر تحديث."] },
        { h: "التواصل", p: ["لأي استفسار، راسلنا عبر صفحة الدعم."] },
      ],
    },
  },
  en: {
    privacy: {
      title: "Privacy Policy", updated: UPDATED,
      intro: "7oba helps you return to your goals after a break. This page explains what we store, why, and how you stay in control.",
      sections: [
        { h: "What we store", p: ["Account data: your email, name, language and time zone.", "What you write: goals, steps, notes and their dates, your messages to the Companion, and support messages.", "Notification data: your browser or device subscription for alerts, and a simple log of what was sent."] },
        { h: "Why we use it", p: ["To show and track your goals, send the reminders you asked for, power the Companion and Hobati suggestions, and answer support messages. We do not sell your data or use it for advertising."] },
        { h: "Who processes it", p: ["Supabase for the database and sign-in, Vercel for hosting, Google Gmail for reminder emails, and Google Gemini to generate Companion replies and Hobati suggestions.", "When you use the Companion or Hobati, your message, or your goal and its steps, is sent to Gemini only to generate the reply. Please avoid entering highly sensitive information there."] },
        { h: "Retention and deleting your account", p: ["We keep your data while your account exists. You can permanently delete your account and all its data at any time from the bottom of your dashboard. This cannot be undone."] },
        { h: "Security", p: ["We use encrypted connections and access rules that keep each user's data separate. No system is perfectly secure, so please choose a strong password."] },
        { h: "Contact", p: ["For questions about your data, or to request a copy or deletion, write to us through the support page or the email listed there."] },
      ],
    },
    terms: {
      title: "Terms of Use", updated: UPDATED,
      intro: "By using 7oba you agree to the following terms.",
      sections: [
        { h: "What the service is", p: ["7oba is an organization and motivation tool. It is not therapy, and not medical, legal or financial advice. Companion and Hobati suggestions are AI-generated and can be wrong, so review them before relying on them."] },
        { h: "Your account", p: ["You are responsible for keeping your password safe and for activity in your account. Use an email you own and accurate details."] },
        { h: "Acceptable use", p: ["Do not use the service for anything unlawful, or to attack, disrupt or abuse it."] },
        { h: "Reminders", p: ["We do our best to deliver reminders on time, but they may be delayed or missed because of your browser, device or network. Do not rely on them alone for critical matters."] },
        { h: "Availability and changes", p: ["The service is provided as is. We may update, change or discontinue features. We will update these terms when needed and show the date of the last update."] },
        { h: "Contact", p: ["For any question, write to us through the support page."] },
      ],
    },
  },
};
