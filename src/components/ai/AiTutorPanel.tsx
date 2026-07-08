"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2, MessageSquarePlus, PanelLeftOpen, PanelLeftClose, Trash2, MessageSquare } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import MoleculeLogo from "@/components/MoleculeLogo";

interface Message { role: "user" | "assistant"; content: string; }
interface Chat { id: string; title: string; messages: Message[]; createdAt: number; }

const border = "rgba(139,92,246,.18)";

function renderInline(text: string, keyPrefix: string) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2] !== undefined) parts.push(<strong key={`${keyPrefix}-b-${i}`} style={{ fontWeight: 700, color: "#fff" }}>{m[2]}</strong>);
    else if (m[3] !== undefined) parts.push(<em key={`${keyPrefix}-i-${i}`}>{m[3]}</em>);
    else if (m[4] !== undefined) parts.push(<code key={`${keyPrefix}-c-${i}`} style={{ background: "rgba(139,92,246,.18)", borderRadius: 4, padding: "1px 5px", fontSize: ".82em" }}>{m[4]}</code>);
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  let key = 0;
  const flush = () => {
    if (bullets.length) {
      blocks.push(
        <ul key={`ul-${key++}`} style={{ margin: "6px 0", paddingLeft: 18, listStyle: "disc" }}>
          {bullets.map((b, j) => <li key={j} style={{ marginBottom: 4 }}>{renderInline(b, `li-${key}-${j}`)}</li>)}
        </ul>
      );
      bullets = [];
    }
  };
  lines.forEach((raw) => {
    const line = raw.trimEnd();
    const bulletMatch = line.match(/^\s*[\*\-]\s+(.*)$/);
    if (bulletMatch) bullets.push(bulletMatch[1]);
    else if (line.trim() === "") flush();
    else { flush(); blocks.push(<p key={`p-${key++}`} style={{ margin: "4px 0" }}>{renderInline(line, `p-${key}`)}</p>); }
  });
  flush();
  return <>{blocks}</>;
}

function TypingDots() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 0" }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", display: "inline-block", animation: "tutorBounce 1.2s infinite ease-in-out", animationDelay: `${i * 0.16}s` }} />
      ))}
      <style>{`@keyframes tutorBounce { 0%,80%,100% { transform: translateY(0); opacity:.4; } 40% { transform: translateY(-5px); opacity:1; } }`}</style>
    </span>
  );
}

function titleFrom(text: string) {
  const t = text.trim().replace(/\s+/g, " ");
  return t.length > 34 ? t.slice(0, 34) + "…" : t || "New chat";
}

export default function AiTutorPanel() {
  const { isAiPanelOpen, toggleAiPanel, activeMap, nodes, selectedNode } = useMapStore();

  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;
  const messages = activeChat?.messages ?? [];

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    if (selectedNode && isAiPanelOpen && messages.length === 0) {
      setInput(`Explain "${selectedNode.label}" and how it connects to the other concepts.`);
    }
  }, [selectedNode, isAiPanelOpen]);

  const newChat = () => {
    setActiveChatId(null);
    setInput("");
    setLoading(false);
    setSidebarOpen(false);
  };

  const openChat = (id: string) => {
    setActiveChatId(id);
    setSidebarOpen(false);
  };

  const deleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeChatId === id) setActiveChatId(null);
  };

  const setActiveMessages = (updater: (m: Message[]) => Message[], chatId: string) => {
    setChats((prev) => prev.map((c) => c.id === chatId ? { ...c, messages: updater(c.messages) } : c));
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input.trim() };

    // ensure there's an active chat; create one if needed
    let chatId = activeChatId;
    if (!chatId) {
      chatId = `chat_${Date.now()}`;
      const chat: Chat = { id: chatId, title: titleFrom(userMsg.content), messages: [userMsg], createdAt: Date.now() };
      setChats((prev) => [chat, ...prev]);
      setActiveChatId(chatId);
    } else {
      setActiveMessages((m) => [...m, userMsg], chatId);
    }

    const priorMessages = (chats.find((c) => c.id === chatId)?.messages ?? []);
    const outgoing = chatId === activeChatId ? [...priorMessages, userMsg] : [userMsg];

    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: outgoing, mapTitle: activeMap?.title ?? "Untitled", nodeLabels: nodes.map((n) => n.label) }),
      });
      if (!res.ok || !res.body) throw new Error("request failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      setActiveMessages((m) => [...m, { role: "assistant", content: "" }], chatId);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setActiveMessages((m) => { const u = [...m]; u[u.length - 1] = { role: "assistant", content: text }; return u; }, chatId);
      }
      if (!text.trim()) {
        setActiveMessages((m) => { const u = [...m]; u[u.length - 1] = { role: "assistant", content: "I couldn't generate a response. Please try again." }; return u; }, chatId);
      }
    } catch {
      setActiveMessages((m) => [...m, { role: "assistant", content: "Something went wrong. Please try again." }], chatId);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <AnimatePresence>
      {isAiPanelOpen && (
        <motion.div
          initial={{ opacity: 0, x: -360 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -360 }}
          transition={{ type: "spring", stiffness: 280, damping: 28 }}
          className="absolute left-4 top-4 bottom-4 w-80 rounded-xl flex flex-col overflow-hidden z-30"
          style={{ background: "rgba(5,4,16,0.94)", border: `1px solid ${border}`, backdropFilter: "blur(16px)", boxShadow: "0 20px 50px -20px rgba(124,58,237,.4)" }}
        >
          {/* header */}
          <div className="flex items-center gap-2 px-3 py-3" style={{ borderBottom: `1px solid ${border}` }}>
            <button onClick={() => setSidebarOpen((v) => !v)} title="Chat history" className="p-1 rounded-md transition-colors" style={{ color: "rgba(196,181,253,.7)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <span className="font-semibold text-sm flex-1 truncate" style={{ color: "#f0ebff" }}>
              {activeChat ? activeChat.title : "AI Tutor"}
            </span>
            <button onClick={newChat} title="New chat" className="p-1 rounded-md transition-colors" style={{ color: "rgba(196,181,253,.7)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              <MessageSquarePlus className="w-4 h-4" />
            </button>
            <button onClick={toggleAiPanel} className="p-1 rounded-md transition-colors" style={{ color: "rgba(196,181,253,.7)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="relative flex-1 overflow-hidden">
            {/* chat history sidebar (slide-out) */}
            <AnimatePresence>
              {sidebarOpen && (
                <motion.div
                  initial={{ x: -260 }}
                  animate={{ x: 0 }}
                  exit={{ x: -260 }}
                  transition={{ type: "spring", stiffness: 320, damping: 30 }}
                  className="absolute inset-y-0 left-0 w-60 z-20 flex flex-col"
                  style={{ background: "rgba(8,6,22,0.98)", borderRight: `1px solid ${border}` }}
                >
                  <div className="px-3 py-2.5 flex items-center gap-2" style={{ borderBottom: `1px solid ${border}` }}>
                    <MessageSquare className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.6)" }} />
                    <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "rgba(167,139,250,.6)" }}>Chats</span>
                  </div>
                  <button onClick={newChat} className="mx-2 mt-2 mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
                    style={{ background: "rgba(139,92,246,.14)", color: "#c4b5fd", border: `1px solid ${border}` }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.22)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.14)")}>
                    <MessageSquarePlus className="w-3.5 h-3.5" /> New chat
                  </button>
                  <div className="flex-1 overflow-y-auto px-2 pb-2">
                    {chats.length === 0 ? (
                      <p className="text-[11px] text-center py-6" style={{ color: "rgba(196,181,253,.35)" }}>No chats yet.</p>
                    ) : (
                      chats.map((c) => (
                        <div key={c.id} onClick={() => openChat(c.id)}
                          className="group flex items-center gap-2 rounded-lg px-2.5 py-2 mb-1 cursor-pointer transition-colors"
                          style={{ background: c.id === activeChatId ? "rgba(139,92,246,.16)" : "transparent" }}
                          onMouseEnter={(e) => { if (c.id !== activeChatId) e.currentTarget.style.background = "rgba(139,92,246,.08)"; }}
                          onMouseLeave={(e) => { if (c.id !== activeChatId) e.currentTarget.style.background = "transparent"; }}>
                          <MessageSquare className="w-3 h-3 shrink-0" style={{ color: "rgba(196,181,253,.5)" }} />
                          <span className="flex-1 text-xs truncate" style={{ color: c.id === activeChatId ? "#f0ebff" : "rgba(224,214,255,.7)" }}>{c.title}</span>
                          <button onClick={(e) => deleteChat(c.id, e)} className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded" style={{ color: "rgba(248,113,113,.6)" }}>
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* messages */}
            <div className="h-full overflow-y-auto px-4 py-3 space-y-3">
              {messages.length === 0 && (
                <div className="flex flex-col items-center text-center py-10 gap-3">
                  <MoleculeLogo size={64} spin interactive />
                  <p className="text-xs" style={{ color: "rgba(196,181,253,.45)" }}>Ask anything about your knowledge map.</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className="max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed"
                    style={msg.role === "user"
                      ? { background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", borderBottomRightRadius: 4 }
                      : { background: "rgba(255,255,255,.05)", color: "#f0ebff", border: `1px solid ${border}`, borderBottomLeftRadius: 4 }}>
                    {msg.content ? (msg.role === "assistant" ? <Markdown text={msg.content} /> : msg.content) : <TypingDots />}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          </div>

          {/* input */}
          <div className="px-3 py-3" style={{ borderTop: `1px solid ${border}` }}>
            <div className="flex items-end gap-2 rounded-lg px-3 py-2" style={{ border: `1px solid ${border}`, background: "rgba(255,255,255,.03)" }}>
              <textarea rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown}
                placeholder="Ask about a concept…" className="flex-1 resize-none bg-transparent text-sm focus:outline-none max-h-28" style={{ color: "#f0ebff" }} />
              <button onClick={sendMessage} disabled={!input.trim() || loading} className="p-1.5 rounded-md shrink-0 transition-opacity"
                style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", opacity: (!input.trim() || loading) ? .4 : 1 }}>
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-xs mt-1.5 text-center" style={{ color: "rgba(196,181,253,.4)" }}>Enter to send · Shift+Enter for new line</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}