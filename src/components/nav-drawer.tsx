"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

const LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/chat", label: "المحادثة" },
  { href: "/adhkar", label: "الأذكار" },
  { href: "/resources", label: "المصادر" },
];

// Hamburger + slide-in drawer with all page links. Shown only on small screens
// (the desktop nav stays in the header).
export function NavDrawer() {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <button className="nav-burger" type="button" onClick={() => setOpen(true)} aria-label="القائمة">
        <Menu size={22} />
      </button>

      {open ? <div className="nav-overlay" onClick={() => setOpen(false)} /> : null}

      <aside className={`nav-drawer ${open ? "open" : ""}`} aria-hidden={!open}>
        <button className="nav-drawer-close" type="button" onClick={() => setOpen(false)} aria-label="إغلاق">
          <X size={20} />
        </button>

        <nav className="nav-drawer-links">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </nav>

        <button className="nav-drawer-theme" type="button" onClick={toggleTheme}>
          {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          {theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
        </button>
      </aside>
    </>
  );
}
