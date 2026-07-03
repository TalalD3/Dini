"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, BookText, Clock, MessagesSquare, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { DiniLogo } from "@/components/dini-logo";
import { SiteFooter } from "@/components/site-footer";
import { NavDrawer } from "@/components/nav-drawer";
import { ThemeProvider, useTheme } from "@/components/theme-provider";

const groups = [
  {
    icon: BookOpen,
    title: "القرآن الكريم",
    intro: "النص القرآني كاملاً مع ترجمات معتمدة لمعانيه:",
    items: [
      "النص القرآني الكامل (٦٢٣٦ آية)",
      "ترجمة المعاني إلى الإنجليزية — Sahih International",
      "ترجمة المعاني إلى الإنجليزية — Yusuf Ali",
      "ترجمة المعاني إلى الفرنسية — Hamidullah",
    ],
  },
  {
    icon: BookText,
    title: "التفسير",
    intro: "شروح معتمدة للآيات، تجمع بين الإيجاز والعمق:",
    items: [
      "المختصر في التفسير",
      "تفسير السعدي",
      "تفسير ابن كثير",
      "وبالإنجليزية: Al-Mukhtasar و Tafsir Ibn Kathir",
    ],
  },
  {
    icon: MessagesSquare,
    title: "الحديث الشريف",
    intro: "أكثر من ٣٦٬٠٠٠ حديث من أمهات كتب السنّة:",
    items: [
      "صحيح البخاري",
      "صحيح مسلم",
      "سنن أبي داود",
      "جامع الترمذي",
      "سنن النسائي",
      "سنن ابن ماجه",
      "موطأ مالك",
      "الأربعون النووية",
      "الأربعون القدسية",
    ],
  },
  {
    icon: Clock,
    title: "مواقيت الصلاة",
    intro: "مواقيت دقيقة حسب موقعك واختيارك:",
    items: [
      "تُحسب حسب دولتك ومدينتك التي تختارها",
      "طرق حساب متعددة: أم القرى، رابطة العالم الإسلامي، الهيئة المصرية، وغيرها",
    ],
  },
  {
    icon: Sparkles,
    title: "الأذكار",
    intro: "أذكار اليوم والليلة من مصدر موثوق:",
    items: ["حصن المسلم — أذكار الصباح والمساء والصلاة وسائر المناسبات"],
  },
];

const credits = [
  "نصوص القرآن والترجمات: Tanzil",
  "التفسير: مجموعة tafsir_api",
  "الحديث: مجموعة hadith-api",
  "مواقيت الصلاة: Aladhan API، وبيانات الدول والمدن من CountriesNow",
  "الأذكار: حصن المسلم",
];

function ResourcesContent() {
  const { theme, toggleTheme } = useTheme();

  return (
    <main className="res-page arabic-page" dir="rtl">
      <header className="chat-header">
        <Link className="brand" href="/" aria-label="العودة إلى الرئيسية">
          <DiniLogo size={64} />
        </Link>
        <div className="chat-header-actions">
          <Link className="back-home" href="/">
            <ArrowRight size={17} />
            الرئيسية
          </Link>
          <button className="theme-toggle solid" type="button" onClick={toggleTheme} aria-label="تغيير الوضع">
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "داكن" : "فاتح"}
          </button>
          <NavDrawer />
        </div>
      </header>

      <section className="res-hero">
        <ShieldCheck size={30} />
        <p className="arabic-kicker">الأمانة والشفافية</p>
        <h1>مصادرنا</h1>
        <p>
          كل إجابة في ديني مبنيّة على نصوص موثوقة، لا على تخمين. هذه قائمة صريحة بكل ما نعتمد عليه، حتى تطمئنّ إلى
          صحّة ما تقرأ ومصدره.
        </p>
      </section>

      <section className="res-grid">
        {groups.map((group) => (
          <article className="res-card" key={group.title}>
            <div className="res-card-head">
              <span className="res-icon">
                <group.icon size={22} />
              </span>
              <h2>{group.title}</h2>
            </div>
            <p className="res-intro">{group.intro}</p>
            <ul className="res-list">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="res-credits">
        <h3>المصادر التقنية للبيانات</h3>
        <ul>
          {credits.map((credit) => (
            <li key={credit}>{credit}</li>
          ))}
        </ul>
      </section>

      <SiteFooter />
    </main>
  );
}

export default function ResourcesPage() {
  return (
    <ThemeProvider>
      <ResourcesContent />
    </ThemeProvider>
  );
}
