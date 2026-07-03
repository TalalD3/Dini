import Link from "next/link";
import { Linkedin } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav className="footer-links">
        <Link href="/">الرئيسية</Link>
        <Link href="/chat">المحادثة</Link>
        <Link href="/adhkar">الأذكار</Link>
        <Link href="/resources">المصادر</Link>
      </nav>
      <span>© 2026 ديني. جميع الحقوق محفوظة - TALAL DOUIBI</span>
      <a
        className="linkedin-link"
        href="https://www.linkedin.com/in/talal-douibi-aa3516256"
        target="_blank"
        rel="noreferrer"
        aria-label="LinkedIn TALAL DOUIBI"
      >
        <Linkedin size={19} />
      </a>
    </footer>
  );
}
