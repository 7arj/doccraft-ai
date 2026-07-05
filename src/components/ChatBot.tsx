"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, MessageSquare, Wand2, X, Bot, Loader2 } from "lucide-react";
import { ChatMessage } from "@/types";

interface ChatBotProps {
  isEnabled: boolean;
  documentId?: string | null;
  onStyleCommand?: (prompt: string) => void;
  documentTitle?: string;
}

type ChatMode = "chat" | "style";

const DEMO_RESPONSES: Record<string, string> = {
  default: "I'm DocCraft AI! Upload a document and connect a Gemini API key to chat with your document, ask questions, summarize sections, or style your export.",
  summarize: "To summarize your document, I'll need a Gemini API key connected. Once set up, I can provide instant semantic summaries of any section.",
  style: "Style commands work great! Try: \"Make all headings deep blue\", \"Use Georgia body font\", or \"Set margins to 1.2 inches\". These will be applied when you export.",
};

export default function ChatBot({ isEnabled, documentId, onStyleCommand, documentTitle }: ChatBotProps) {
  const [mode, setMode] = useState<ChatMode>("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: documentTitle
        ? `Document loaded: **${documentTitle}**. Ask me anything about it, or switch to **Style Mode** to customize your export formatting.`
        : "Upload a document to start chatting. I can answer questions, summarize sections, translate text, and style your export.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    const prompt = input.trim();
    setInput("");
    setIsLoading(true);

    // In style mode, dispatch to parent
    if (mode === "style" && onStyleCommand) {
      // Show loading
      const loadingMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: "Parsing your style command...",
        timestamp: new Date(),
        isLoading: true,
      };
      setMessages((prev) => [...prev, loadingMsg]);

      try {
        await onStyleCommand(prompt);
        setMessages((prev) =>
          prev.map((m) =>
            m.isLoading
              ? {
                  ...m,
                  isLoading: false,
                  content: `✅ Style applied! Your export will use: *"${prompt}"*. Click **Export** to download with these styles.`,
                }
              : m
          )
        );
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.isLoading
              ? { ...m, isLoading: false, content: "❌ Couldn't apply style. Check your Gemini API key." }
              : m
          )
        );
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // RAG chat mode
    if (!isEnabled) {
      // Demo mode without API key
      await new Promise((r) => setTimeout(r, 800));
      const lower = prompt.toLowerCase();
      const response =
        lower.includes("summar") ? DEMO_RESPONSES.summarize :
        lower.includes("style") || lower.includes("format") || lower.includes("font") || lower.includes("color") ? DEMO_RESPONSES.style :
        DEMO_RESPONSES.default;

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: response + "\n\n*Connect a Gemini API key in `.env.local` to enable full RAG capabilities.*",
          timestamp: new Date(),
        },
      ]);
      setIsLoading(false);
      return;
    }

    // Real RAG call
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt, documentId }),
      });

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.response ?? "Sorry, I couldn't generate a response.",
          timestamp: new Date(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          role: "assistant",
          content: "❌ Chat error. Please check your API key and try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const quickActions = mode === "chat"
    ? ["Summarize this document", "What are the main topics?", "Extract key points"]
    : ["Make headings deep blue", "Use Georgia font, 1.2\" margins", "Format for print with page numbers"];

  return (
    <div className="flex flex-col h-full" style={{ gap: 0 }}>
      {/* Header */}
      <div style={{ padding: "16px 16px 12px" }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
          <div className="flex items-center gap-2">
            <Bot size={16} style={{ color: "var(--accent-forest)" }} />
            <h3
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontStyle: "italic",
                fontSize: "1.05rem",
                color: "var(--accent-forest)",
              }}
            >
              AI Assistant
            </h3>
          </div>
          {!isEnabled && (
            <span className="badge" style={{ fontSize: "0.65rem", background: "rgba(168,90,56,0.1)", color: "var(--accent-clay)", border: "1px solid rgba(168,90,56,0.2)" }}>
              Demo Mode
            </span>
          )}
        </div>

        {/* Mode toggle */}
        <div
          style={{
            display: "flex",
            background: "rgba(26,24,22,0.05)",
            borderRadius: 10,
            padding: 3,
            gap: 2,
          }}
        >
          <button
            onClick={() => setMode("chat")}
            style={{
              flex: 1,
              fontSize: "0.75rem",
              fontWeight: 600,
              padding: "6px 4px",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              transition: "all 0.2s ease",
              background: mode === "chat" ? "white" : "transparent",
              color: mode === "chat" ? "var(--accent-forest)" : "var(--text-muted)",
              boxShadow: mode === "chat" ? "0 1px 6px rgba(26,24,22,0.1)" : "none",
            }}
            id="chat-mode-btn"
          >
            <MessageSquare size={12} /> Chat with Doc
          </button>
          <button
            onClick={() => setMode("style")}
            style={{
              flex: 1,
              fontSize: "0.75rem",
              fontWeight: 600,
              padding: "6px 4px",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              transition: "all 0.2s ease",
              background: mode === "style" ? "white" : "transparent",
              color: mode === "style" ? "var(--accent-clay)" : "var(--text-muted)",
              boxShadow: mode === "style" ? "0 1px 6px rgba(26,24,22,0.1)" : "none",
            }}
            id="style-mode-btn"
          >
            <Wand2 size={12} /> Style-via-Prompt
          </button>
        </div>
      </div>

      <div className="divider" style={{ margin: "0 16px" }} />

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px 14px",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className="animate-fade-in-up"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: msg.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            <div className={msg.role === "user" ? "chat-bubble-user" : "chat-bubble-ai"}>
              {msg.isLoading ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Loader2 size={12} className="animate-spin" />
                  <span>{msg.content}</span>
                </div>
              ) : (
                <span style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                  {msg.content.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1")}
                </span>
              )}
            </div>
            <span style={{ fontSize: "0.68rem", color: "var(--text-subtle)", marginTop: 3, padding: "0 4px" }}>
              {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        ))}
        {isLoading && (
          <div className="chat-bubble-ai animate-fade-in" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Loader2 size={12} className="animate-spin" />
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Thinking...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick actions */}
      <div style={{ padding: "8px 14px 0", display: "flex", flexWrap: "wrap", gap: 5 }}>
        {quickActions.map((action) => (
          <button
            key={action}
            onClick={() => setInput(action)}
            style={{
              fontSize: "0.72rem",
              padding: "4px 10px",
              border: "1px solid rgba(26,24,22,0.12)",
              borderRadius: 100,
              background: "rgba(255,255,255,0.5)",
              color: "var(--text-muted)",
              cursor: "pointer",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLButtonElement).style.background = "rgba(255,255,255,0.8)";
              (e.target as HTMLButtonElement).style.color = "var(--text-charcoal)";
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLButtonElement).style.background = "rgba(255,255,255,0.5)";
              (e.target as HTMLButtonElement).style.color = "var(--text-muted)";
            }}
          >
            {action}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding: "10px 14px 14px" }}>
        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "flex-end",
            background: "rgba(255,255,255,0.55)",
            borderRadius: 14,
            border: "1.5px solid rgba(255,255,255,0.6)",
            padding: "8px 10px 8px 14px",
            backdropFilter: "blur(8px)",
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === "style"
                ? "e.g. Make H2 headings terracotta, use Georgia font..."
                : "Ask anything about your document..."
            }
            rows={1}
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              outline: "none",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: "0.875rem",
              color: "var(--text-charcoal)",
              resize: "none",
              maxHeight: 80,
              lineHeight: 1.5,
            }}
            aria-label="Chat input"
            id="chat-input"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: "none",
              background: input.trim() && !isLoading
                ? mode === "style" ? "var(--accent-clay)" : "var(--accent-forest)"
                : "rgba(26,24,22,0.1)",
              color: input.trim() && !isLoading ? "white" : "var(--text-subtle)",
              cursor: input.trim() && !isLoading ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s ease",
              flexShrink: 0,
            }}
            aria-label="Send message"
            id="send-btn"
          >
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}
