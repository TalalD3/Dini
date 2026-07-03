"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Moon, RotateCcw, Search, Sun } from "lucide-react";
import { DiniLogo } from "@/components/dini-logo";
import { SiteFooter } from "@/components/site-footer";
import { NavDrawer } from "@/components/nav-drawer";
import { ThemeProvider, useTheme } from "@/components/theme-provider";
import adhkarData from "@/data/adhkar/adhkar.json";

type Category = { category: string; items: { text: string; count: number }[] };
const categories = (adhkarData as { categories: Category[] }).categories;

function AdhkarContent() {
  const { theme, toggleTheme } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [counts, setCounts] = useState<Record<number, number>>({});

  const filtered = useMemo(
    () =>
      categories
        .map((category, index) => ({ category, index }))
        .filter(({ category }) => category.category.includes(query.trim())),
    [query],
  );

  const active = categories[activeIndex];

  function selectCategory(index: number) {
    setActiveIndex(index);
    setCounts({});
  }

  function tap(itemIndex: number, max: number) {
    setCounts((prev) => {
      const current = prev[itemIndex] ?? 0;
      return { ...prev, [itemIndex]: current >= max ? 0 : current + 1 };
    });
  }

  return (
    <main className="adhkar-page arabic-page" dir="rtl">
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

      <div className="adhkar-layout">
        <aside className="adhkar-cats" aria-label="أقسام الأذكار">
          <div className="adhkar-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث عن قسم..."
              aria-label="بحث عن قسم"
            />
          </div>
          <div className="adhkar-cat-list">
            {filtered.map(({ category, index }) => (
              <button
                key={index}
                type="button"
                className={index === activeIndex ? "active" : ""}
                onClick={() => selectCategory(index)}
              >
                {category.category}
              </button>
            ))}
          </div>
        </aside>

        <section className="adhkar-list" aria-label="الأذكار">
          <div className="adhkar-list-head">
            <p className="arabic-kicker">الأذكار</p>
            <h1>{active.category}</h1>
            <span className="adhkar-hint">اضغط على الذِّكر للعدّ</span>
          </div>

          {active.items.map((item, index) => {
            const done = (counts[index] ?? 0) >= item.count;
            return (
              <article
                key={index}
                className={`dhikr-card ${done ? "done" : ""}`}
                onClick={() => tap(index, item.count)}
              >
                <p className="dhikr-text">{item.text}</p>
                <div className="dhikr-meta">
                  <span className="dhikr-count">
                    {(counts[index] ?? 0)} / {item.count}
                  </span>
                  {done ? (
                    <span className="dhikr-reset">
                      <RotateCcw size={13} /> تم — اضغط للإعادة
                    </span>
                  ) : (
                    <span className="dhikr-repeat">التكرار: {item.count}</span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}

export default function AdhkarPage() {
  return (
    <ThemeProvider>
      <AdhkarContent />
    </ThemeProvider>
  );
}
