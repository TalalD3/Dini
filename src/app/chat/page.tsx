"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Home, Menu, MessageSquarePlus, Moon, Send, Sparkles, Sun, Trash2, X } from "lucide-react";
import { DiniLogo } from "@/components/dini-logo";
import { ThemedSelect } from "@/components/themed-select";
import { ThemeProvider, useTheme } from "@/components/theme-provider";
import { ChatMessage, createSafeAssistantReply, phaseOneSources } from "@/lib/demo-engine";

type ChatSession = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
};

type Provider = "auto" | "gemini" | "groq" | "deepseek";

const STORAGE_KEY = "dini-chat-sessions-v1";

const starterQuestions = [
  "ما معنى آية الكرسي؟",
  "تفسير سورة البقرة آية 255",
  "حديث عن النية والإخلاص",
  "ماذا يقول القرآن عن الصبر؟",
];

function createSession(): ChatSession {
  const now = Date.now();
  return { id: String(now) + Math.random().toString(36).slice(2, 6), title: "محادثة جديدة", createdAt: now, updatedAt: now, messages: [] };
}

function hasUserMessage(session: ChatSession): boolean {
  return session.messages.some((message) => message.role === "user");
}

function getSessionTitle(question: string) {
  const clean = question.trim().replace(/\s+/g, " ");
  return clean.length > 34 ? `${clean.slice(0, 34)}...` : clean || "محادثة جديدة";
}

function ChatPageContent() {
  const { theme, toggleTheme } = useTheme();
  const [input, setInput] = useState("");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [provider, setProvider] = useState<Provider>("auto");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Each visit starts a fresh empty chat; saved chats stay in the sidebar.
  useEffect(() => {
    let saved: ChatSession[] = [];
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as ChatSession[];
        if (Array.isArray(parsed)) saved = parsed.filter(hasUserMessage);
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    const fresh = createSession();
    setSessions([fresh, ...saved]);
    setActiveId(fresh.id);
    setIsLoaded(true);
  }, []);

  // Persist only real chats (drop empty ones so they don't pile up).
  useEffect(() => {
    if (!isLoaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.filter(hasUserMessage)));
  }, [isLoaded, sessions]);

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeId) ?? sessions[0],
    [activeId, sessions],
  );

  const savedSessions = useMemo(() => sessions.filter(hasUserMessage), [sessions]);
  const messages = activeSession?.messages ?? [];

  // Keep the view pinned to the latest message.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, isSubmitting, activeId]);

  function startNewChat() {
    setSessions((current) => {
      const real = current.filter(hasUserMessage);
      const fresh = createSession();
      setActiveId(fresh.id);
      return [fresh, ...real];
    });
    setInput("");
    setSidebarOpen(false);
  }

  function deleteSession(id: string) {
    setSessions((current) => {
      const remaining = current.filter((session) => session.id !== id);
      if (remaining.length === 0) {
        const replacement = createSession();
        setActiveId(replacement.id);
        return [replacement];
      }
      if (id === activeId) setActiveId(remaining[0].id);
      return remaining;
    });
  }

  async function submitQuestion(event?: FormEvent<HTMLFormElement>, value?: string) {
    event?.preventDefault();
    const question = (value ?? input).trim();
    if (!question || !activeSession || isSubmitting) return;

    const now = Date.now();
    const targetSessionId = activeSession.id;
    const userMessage: ChatMessage = { id: now, role: "user", content: question };
    const pendingMessage: ChatMessage = {
      id: now + 1,
      role: "assistant",
      content: "جاري البحث في المصادر...",
      sources: phaseOneSources,
    };

    setSessions((current) =>
      current
        .map((session) => {
          if (session.id !== targetSessionId) return session;
          const shouldRename = session.title === "محادثة جديدة";
          return {
            ...session,
            title: shouldRename ? getSessionTitle(question) : session.title,
            updatedAt: now,
            messages: [...session.messages, userMessage, pendingMessage],
          };
        })
        .sort((a, b) => b.updatedAt - a.updatedAt),
    );
    setInput("");
    setIsSubmitting(true);

    const history = (activeSession.messages ?? [])
      .filter((message) => message.content && message.content !== pendingMessage.content)
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content, refs: message.sources?.map((s) => s.reference) }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, provider, history }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const assistantMessage = (await response.json()) as ChatMessage;
      setSessions((current) =>
        current.map((session) =>
          session.id === targetSessionId
            ? {
                ...session,
                updatedAt: Date.now(),
                messages: session.messages.map((message) => (message.id === pendingMessage.id ? assistantMessage : message)),
              }
            : session,
        ),
      );
    } catch {
      setSessions((current) =>
        current.map((session) =>
          session.id === targetSessionId
            ? {
                ...session,
                updatedAt: Date.now(),
                messages: session.messages.map((message) =>
                  message.id === pendingMessage.id
                    ? createSafeAssistantReply(question, "تعذّر الاتصال بالخادم الآن. حاول مرة أخرى.")
                    : message,
                ),
              }
            : session,
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="chat-app arabic-page" dir="rtl">
      {sidebarOpen ? <div className="chat-overlay" onClick={() => setSidebarOpen(false)} /> : null}

      <aside className={`chat-side ${sidebarOpen ? "open" : ""}`}>
        <div className="chat-side-head">
          <Link className="brand" href="/" aria-label="ديني">
            <DiniLogo size={48} />
          </Link>
          <button className="chat-side-close" type="button" onClick={() => setSidebarOpen(false)} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <button className="new-chat-button" type="button" onClick={startNewChat}>
          <MessageSquarePlus size={18} />
          محادثة جديدة
        </button>

        <div className="chat-side-list">
          {savedSessions.length === 0 ? <p className="chat-side-empty">لا توجد محادثات محفوظة بعد.</p> : null}
          {savedSessions.map((session) => (
            <div className={`history-item ${session.id === activeId ? "active" : ""}`} key={session.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveId(session.id);
                  setSidebarOpen(false);
                }}
              >
                <span>{session.title}</span>
                <small>{new Date(session.updatedAt).toLocaleDateString("ar")}</small>
              </button>
              <button className="delete-chat" type="button" onClick={() => deleteSession(session.id)} aria-label="حذف">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <nav className="chat-side-nav">
          <Link href="/">
            <Home size={16} /> الرئيسية
          </Link>
          <Link href="/adhkar">
            <Sparkles size={16} /> الأذكار
          </Link>
          <button type="button" onClick={toggleTheme}>
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            {theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
          </button>
        </nav>
      </aside>

      <section className="chat-main">
        <header className="chat-bar">
          <button className="chat-menu" type="button" onClick={() => setSidebarOpen(true)} aria-label="القائمة">
            <Menu size={20} />
          </button>
          <Link className="brand" href="/" aria-label="ديني">
            <DiniLogo size={40} />
          </Link>
          <ThemedSelect
            variant="pill"
            value={provider}
            onChange={(next) => setProvider(next as Provider)}
            options={[
              { value: "auto", label: "Auto" },
              { value: "gemini", label: "Gemini" },
              { value: "groq", label: "Groq" },
              { value: "deepseek", label: "DeepSeek" },
            ]}
            ariaLabel="مزود الذكاء الاصطناعي"
            disabled={isSubmitting}
            leading={<Sparkles size={15} />}
          />
        </header>

        <div className="chat-scroll" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="chat-empty">
              <DiniLogo size={72} />
              <h2>كيف أساعدك اليوم؟</h2>
              <p>اسأل عن آية أو تفسيرها أو حديث. كل جواب مبني على مصدر.</p>
              <div className="chat-suggestions">
                {starterQuestions.map((question) => (
                  <button type="button" key={question} onClick={() => submitQuestion(undefined, question)}>
                    {question}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="chat-thread">
              {messages.map((message) => (
                <article className={`msg ${message.role}`} key={message.id}>
                  <div className="msg-label">{message.role === "assistant" ? "ديني" : "أنت"}</div>
                  <div className="msg-body">
                    <p>{message.content}</p>
                    {message.role === "assistant" && message.sources ? (
                      <div className="msg-sources">
                        {message.sources.slice(0, 4).map((source, index) => (
                          <span key={`${source.reference}-${index}`}>{source.reference || source.title}</span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <form className="chat-dock" onSubmit={submitQuestion}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="اكتب سؤالك عن القرآن أو التفسير أو الحديث..."
            aria-label="السؤال"
            disabled={isSubmitting}
          />
          <button type="submit" aria-label="إرسال" disabled={isSubmitting || !input.trim()}>
            <Send size={18} />
          </button>
        </form>
      </section>
    </main>
  );
}

export default function ChatPage() {
  return (
    <ThemeProvider>
      <ChatPageContent />
    </ThemeProvider>
  );
}
