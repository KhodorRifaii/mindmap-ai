"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Sparkles, Loader2, MessageSquarePlus } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

interface Message { role: "user" | "assistant"; content: string; }

const border = "rgba(139,92,246,.2)";

function renderInline(text: string, keyPrefix: string) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2] !== undefined) {
      parts.push(<strong key={`${keyPrefix}-b-${i}`} style={{ fontWeight: 700, color: "#fff" }}>{m[2]}</strong>);
    } else if (m[3] !== undefined) {
      parts.push(<em key={`${keyPrefix}-i-${i}`}>{m[3]}</em>);
    } else if (m[4] !== undefined) {
      parts.push(<code key={`${keyPrefix}-c-${i}`} style={{ background: "rgba(139,92,246,.18)", borderRadius: 4, padding: "1px 5px", fontSize: ".82em" }}>{m[4]}</code>);
    }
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
          {bullets.map((b, j) => (
            <li key={j} style={{ marginBottom: 4 }}>{renderInline(b, `li-${key}-${j}`)}</li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };

  lines.forEach((raw) => {
    const line = raw.trimEnd();
    const bulletMatch = line.match(/^\s*[\*\-]\s+(.*)$/);
    if (bulletMatch) {
      bullets.push(bulletMatch[1]);
    } else if (line.trim() === "") {
      flush();
    } else {
      flush();
      blocks.push(<p key={`p-${key++}`} style={{ margin: "4px 0" }}>{renderInline(line, `p-${key}`)}</p>);
    }
  });
  flush();

  return <>{blocks}</>;
}

function TypingDots() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 0" }}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "linear-gradient(120deg,#a78bfa,#22d3ee)",
            display: "inline-block",
            animation: "tutorBounce 1.2s infinite ease-in-out",
            animationDelay: `${i * 0.16}s`,
          }}
        />
      ))}
      <style>{`
        @keyframes tutorBounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </span>
  );
}

export default function AiTutorPanel() {
  const { isAiPanelOpen, toggleAiPanel, activeMap, nodes, selectedNode } = useMapStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    if (selectedNode && isAiPanelOpen && messages.length === 0) {
      setInput(`Explain "${selectedNode.label}" and how it connects to the other concepts.`);
    }
  }, [selectedNode, isAiPanelOpen]);

  const clearChat = () => {
    setMessages([]);
    setInput("");
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          messages:   [...messages, userMsg],
          mapTitle:   activeMap?.title ?? "Untitled",
          nodeLabels: nodes.map((n) => n.label),
        }),
      });

      if (!res.ok || !res.body) throw new Error("request failed");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let   text    = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content: text };
          return updated;
        });
      }

      if (!text.trim()) {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content: "I couldn't generate a response. Please try again." };
          return updated;
        });
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Something went wrong. Please try again." }]);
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
          className="absolute left-4 top-4 bottom-4 w-80 rounded-2xl flex flex-col overflow-hidden z-30"
          style={{ background: "rgba(4,3,8,0.92)", border: `1px solid ${border}`, backdropFilter: "blur(20px)", boxShadow: "0 24px 60px -20px rgba(124,58,237,.5), inset 0 1px 0 rgba(255,255,255,.06)" }}
        >
          <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: `1px solid ${border}` }}>
            <Sparkles className="w-4 h-4" style={{ color: "#a78bfa" }} />
            <span className="font-semibold text-sm flex-1" style={{ color: "#f0ebff" }}>AI Tutor</span>
            {messages.length > 0 && (
              <button onClick={clearChat} title="New chat" className="p-1 rounded-md transition-colors mr-0.5" style={{ color: "rgba(196,181,253,.6)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.12)"; e.currentTarget.style.color = "#c4b5fd"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; }}>
                <MessageSquarePlus className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={toggleAiPanel} className="p-1 rounded-md transition-colors" style={{ color: "rgba(196,181,253,.6)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8 space-y-2">
                <Sparkles className="w-8 h-8 mx-auto" style={{ color: "rgba(167,139,250,.4)" }} />
                <p className="text-xs" style={{ color: "rgba(196,181,253,.45)" }}>Ask anything about your knowledge map.</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className="max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed"
                  style={msg.role === "user"
                    ? { background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", borderBottomRightRadius: 4 }
                    : { background: "rgba(255,255,255,.06)", color: "#f0ebff", border: `1px solid ${border}`, borderBottomLeftRadius: 4 }}
                >
                  {msg.content
                    ? (msg.role === "assistant" ? <Markdown text={msg.content} /> : msg.content)
                    : <TypingDots />}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="px-3 py-3" style={{ borderTop: `1px solid ${border}` }}>
            <div className="flex items-end gap-2 rounded-lg px-3 py-2" style={{ border: `1px solid ${border}`, background: "rgba(255,255,255,.05)" }}>
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about a concept…"
                className="flex-1 resize-none bg-transparent text-sm focus:outline-none max-h-28"
                style={{ color: "#f0ebff" }}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || loading}
                className="p-1.5 rounded-md shrink-0 transition-opacity"
                style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", opacity: (!input.trim() || loading) ? .4 : 1 }}
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-xs mt-1.5 text-center" style={{ color: "rgba(196,181,253,.4)" }}>
              Enter to send · Shift+Enter for new line
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}