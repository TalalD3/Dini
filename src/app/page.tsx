"use client";

import Link from "next/link";
import { ArrowLeft, BookOpen, BookText, MessagesSquare, Moon, Scale, ShieldCheck, Sun } from "lucide-react";
import { DiniLogo } from "@/components/dini-logo";
import { SiteFooter } from "@/components/site-footer";
import { PrayerTimes } from "@/components/prayer-times";
import { NavDrawer } from "@/components/nav-drawer";
import { ThemeProvider, useTheme } from "@/components/theme-provider";

const offerings = [
  {
    icon: BookOpen,
    title: "القرآن الكريم",
    text: "نصّ القرآن كاملاً بدقّةٍ وضبط، مع معانٍ واضحة تُعينك على الفهم الصحيح لكل آية.",
  },
  {
    icon: MessagesSquare,
    title: "الحديث الشريف",
    text: "أحاديث موثوقة مع بيان درجتها من الصحّة، وبحثٌ سريع يوصلك إلى ما تطلب بسهولة.",
  },
  {
    icon: BookText,
    title: "التفسير",
    text: "شرحٌ ميسّر وعميق للآيات يزيدك فهماً لمعانيها ومقاصدها من كلام أهل العلم.",
  },
  {
    icon: Scale,
    title: "الفقه والمذاهب",
    text: "عرضٌ متوازن يجمع بين آراء المذاهب ليتكوّن لديك تصوّرٌ واضحٌ ومنصفٌ للمسألة.",
  },
];

function HomePage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <main className="site-shell arabic-page" dir="rtl">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="ديني">
          <DiniLogo size={72} />
        </Link>

        <nav className="nav-links" aria-label="التنقل الرئيسي">
          <a href="#offer">المميزات</a>
          <Link href="/adhkar">الأذكار</Link>
          <Link href="/resources">المصادر</Link>
          <Link href="/chat">المحادثة</Link>
        </nav>

        <div className="header-end">
          <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label="تغيير الوضع">
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            {theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
          </button>
          <NavDrawer />
        </div>
      </header>

      <section className="hero landing-hero">
        <div className="hero-copy">
          <p className="arabic-kicker">بسم الله</p>
          <h1>ديني</h1>
          <p>
            مساعد معرفة إسلامية مبني على المصادر فقط. الهدف أن تكون كل إجابة مرتبطة
            بنص موثوق من القرآن أو التفسير أو الحديث، ولا توجد إجابة بدون مصدر.
          </p>
          <div className="hero-actions">
            <Link className="primary-action" href="/chat">
              ابدأ المحادثة
              <ArrowLeft size={18} />
            </Link>
            <a className="secondary-action" href="#method">
              كيف يعمل؟
            </a>
          </div>
        </div>

        <aside className="landing-panel" aria-label="وضع الحماية">
          <ShieldCheck size={30} />
          <h2>إجابات مقيدة بالمصادر</h2>
          <p>
            في المرحلة الأولى سيتم التركيز على القرآن، التفسير، والحديث. الفقه
            والمذاهب والفتاوى ستبقى لمرحلة لاحقة بعد تنظيم المصادر.
          </p>
        </aside>
      </section>

      <section className="prayer-section" aria-label="مواقيت الصلاة">
        <PrayerTimes />
      </section>

      <section className="source-section" id="offer">
        <div className="section-heading">
          <p className="arabic-kicker">العلم</p>
          <h2>معرفةٌ موثوقة بين يديك</h2>
          <p className="section-sub">
            علمٌ منظّم وواضح، تصل إليه بسهولة وأنت مطمئنٌّ إلى صحّته ودقّته.
          </p>
        </div>

        <div className="source-grid">
          {offerings.map((item) => (
            <article className="source-card" key={item.title}>
              <div className="source-icon">
                <item.icon size={26} />
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>

        <div className="source-cta">
          <Link className="secondary-action dark" href="/resources">
            تعرّف على مصادرنا بالتفصيل
            <ArrowLeft size={16} />
          </Link>
        </div>
      </section>

      <section className="method-section" id="method">
        <div>
          <p className="arabic-kicker">الأمانة</p>
          <h2>الاسترجاع أولا، ثم الجواب</h2>
        </div>
        <div className="method-list">
          <p>إذا لم توجد مصادر مسترجعة، لا يتم توليد جواب.</p>
          <p>كل ادعاء يجب أن يكون مرتبطا بمرجع واضح.</p>
          <p>الفقه والمذاهب والفتاوى مؤجلة إلى مرحلة لاحقة.</p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

export default function Home() {
  return (
    <ThemeProvider>
      <HomePage />
    </ThemeProvider>
  );
}
