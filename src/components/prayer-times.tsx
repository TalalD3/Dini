"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Clock, MapPin, Settings2 } from "lucide-react";
import { ThemedSelect } from "@/components/themed-select";
import countriesData from "@/data/geo/countries.json";

const COUNTRIES = countriesData as string[];
const STORAGE_KEY = "dini-prayer-settings-v1";

const METHODS = [
  { id: "4", label: "أم القرى (مكة)" },
  { id: "3", label: "رابطة العالم الإسلامي" },
  { id: "5", label: "الهيئة المصرية" },
  { id: "2", label: "ISNA (أمريكا الشمالية)" },
  { id: "1", label: "كراتشي" },
  { id: "8", label: "الخليج" },
  { id: "12", label: "فرنسا (UOIF)" },
  { id: "13", label: "تركيا (ديانت)" },
];

const PRAYERS = [
  { key: "Fajr", label: "الفجر" },
  { key: "Dhuhr", label: "الظهر" },
  { key: "Asr", label: "العصر" },
  { key: "Maghrib", label: "المغرب" },
  { key: "Isha", label: "العشاء" },
] as const;

type Settings = { city: string; country: string; method: string };
type PrayerData = {
  timings: Record<string, string>;
  hijri: { day: string; month: { ar: string }; year: string } | null;
  meta: { method: string | null };
};

function toMinutes(hhmm: string): number {
  const [h, m] = (hhmm ?? "0:0").split(":").map(Number);
  return h * 60 + m;
}

function formatCountdown(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `بعد ${h} س و${m} د`;
  if (h > 0) return `بعد ${h} ساعة`;
  return `بعد ${m} دقيقة`;
}

export function PrayerTimes() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [data, setData] = useState<PrayerData | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [form, setForm] = useState<Settings>({ city: "", country: "", method: "4" });
  const [cities, setCities] = useState<string[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);

  // Load the chosen country's cities for the city dropdown.
  useEffect(() => {
    if (!form.country) {
      setCities([]);
      return;
    }
    let cancelled = false;
    setCitiesLoading(true);
    fetch(`/api/cities?country=${encodeURIComponent(form.country)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setCities(Array.isArray(j.cities) ? j.cities : []);
      })
      .catch(() => {
        if (!cancelled) setCities([]);
      })
      .finally(() => {
        if (!cancelled) setCitiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [form.country]);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Settings;
        setSettings(parsed);
        setForm(parsed);
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!settings) return;
    setStatus("loading");
    const params = new URLSearchParams(settings);
    fetch(`/api/prayer-times?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.error) {
          setStatus("error");
          setData(null);
        } else {
          setData(j);
          setStatus("idle");
        }
      })
      .catch(() => setStatus("error"));
  }, [settings]);

  const next = useMemo(() => {
    if (!data) return null;
    const current = now.getHours() * 60 + now.getMinutes();
    for (const prayer of PRAYERS) {
      const minutes = toMinutes(data.timings[prayer.key]);
      if (minutes > current) return { key: prayer.key, label: prayer.label, mins: minutes - current };
    }
    return { key: "Fajr", label: "الفجر", mins: 24 * 60 - current + toMinutes(data.timings.Fajr) };
  }, [data, now]);

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.city.trim() || !form.country.trim()) return;
    const cleaned = { ...form, city: form.city.trim(), country: form.country.trim() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    setSettings(cleaned);
    setEditing(false);
  }

  if (!loaded) return null;

  if (!settings || editing) {
    return (
      <form className="prayer-form" onSubmit={saveSettings}>
        <h3>
          <MapPin size={18} /> مواقيت الصلاة
        </h3>
        <p>اختر بلدك ثم مدينتك لعرض مواقيت الصلاة.</p>
        <div className="prayer-form-row">
          <ThemedSelect
            value={form.country}
            onChange={(next) => setForm({ ...form, country: next, city: "" })}
            options={COUNTRIES.map((country) => ({ value: country, label: country }))}
            placeholder="اختر البلد..."
            searchable
            ariaLabel="البلد"
          />
          <ThemedSelect
            value={form.city}
            onChange={(next) => setForm({ ...form, city: next })}
            options={cities.map((city) => ({ value: city, label: city }))}
            placeholder={
              !form.country
                ? "اختر البلد أولا"
                : citiesLoading
                ? "...جاري تحميل المدن"
                : cities.length === 0
                ? "لا توجد مدن"
                : "اختر المدينة..."
            }
            searchable
            disabled={!form.country || citiesLoading || cities.length === 0}
            ariaLabel="المدينة"
          />
        </div>
        <label className="prayer-field-label">طريقة حساب المواقيت</label>
        <ThemedSelect
          value={form.method}
          onChange={(next) => setForm({ ...form, method: next })}
          options={METHODS.map((m) => ({ value: m.id, label: m.label }))}
          ariaLabel="طريقة الحساب"
        />
        <small className="prayer-field-hint">
          تختلف مواقيت الفجر والعشاء قليلاً حسب الجهة المعتمدة في بلدك. اختر الأقرب لبلدك.
        </small>
        <button type="submit" disabled={!form.country || !form.city}>
          عرض المواقيت
        </button>
      </form>
    );
  }

  return (
    <div className="prayer-widget">
      <div className="prayer-head">
        <div>
          <p className="eyebrow">مواقيت الصلاة</p>
          <strong>{settings.city}</strong>
          {data?.hijri ? (
            <span className="prayer-date">
              {data.hijri.day} {data.hijri.month.ar} {data.hijri.year} هـ
            </span>
          ) : null}
        </div>
        <button type="button" className="prayer-settings" onClick={() => setEditing(true)} aria-label="تغيير الموقع">
          <Settings2 size={17} />
        </button>
      </div>

      {status === "loading" ? <p className="prayer-status">...جاري التحميل</p> : null}
      {status === "error" ? (
        <p className="prayer-status">تعذّر جلب المواقيت. تحقّق من اسم المدينة والبلد.</p>
      ) : null}

      {data ? (
        <>
          {next ? (
            <div className="prayer-next">
              <Clock size={16} />
              <span>
                الصلاة القادمة: <strong>{next.label}</strong> {formatCountdown(next.mins)}
              </span>
            </div>
          ) : null}
          <div className="prayer-grid">
            {PRAYERS.map((prayer) => (
              <div className={`prayer-cell ${next?.key === prayer.key ? "active" : ""}`} key={prayer.key}>
                <span className="prayer-name">{prayer.label}</span>
                <span className="prayer-time">{data.timings[prayer.key]}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
