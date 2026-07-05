"use client";

import { useState, useCallback, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { ParsedDocument, ExportMode, FileFormat, StyleConfig } from "@/types";
import OutlineTree from "@/components/OutlineTree";
import ChatBot from "@/components/ChatBot";
import ExportControls from "@/components/ExportControls";
import { Eye, Edit3, List, MessageSquare, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface WorkspacePanelProps {
  document: ParsedDocument;
}

type LeftTab = "outline" | "chat";
type RightTab = "preview" | "edit";
type EmbedStatus = "idle" | "embedding" | "done" | "error";

export default function WorkspacePanel({ document }: WorkspacePanelProps) {
  const [selectedSections, setSelectedSections] = useState<Set<string>>(
    new Set(document.headings.map((h) => h.id))
  );
  const [exportMode, setExportMode] = useState<ExportMode>("single");
  const [exportFormat, setExportFormat] = useState<FileFormat>("md");
  const [styleConfig, setStyleConfig] = useState<StyleConfig>({});
  const [leftTab, setLeftTab] = useState<LeftTab>("outline");
  const [rightTab, setRightTab] = useState<RightTab>("preview");
  const [editContent, setEditContent] = useState(document.markdown);
  const [embedStatus, setEmbedStatus] = useState<EmbedStatus>("idle");
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [embedError, setEmbedError] = useState<string | null>(null);

  // Whether AI chat is ready (embedding completed)
  const isApiEnabled = embedStatus === "done";

  // ── Auto-embed document when workspace opens ──────────────────────────────
  useEffect(() => {
    const embed = async () => {
      setEmbedStatus("embedding");
      try {
        const res = await fetch("/api/embed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            markdown: document.markdown,
            documentName: document.title,
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error ?? "Embedding failed");
        }

        const { documentId: id } = await res.json();
        setDocumentId(id);
        setEmbedStatus("done");
      } catch (err) {
        console.error("[WorkspacePanel] Embed error:", err);
        setEmbedError(err instanceof Error ? err.message : "Embedding failed");
        setEmbedStatus("error");
      }
    };

    embed();
  }, [document.markdown, document.title]);

  const handleStyleCommand = useCallback(async (prompt: string) => {
    const res = await fetch("/api/style", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) throw new Error("Style API failed");
    const { style } = await res.json();
    setStyleConfig(style ?? {});
  }, []);

  const currentMarkdown = rightTab === "edit" ? editContent : document.markdown;

  // Embed status indicator shown in the AI Chat tab
  const EmbedIndicator = () => {
    if (embedStatus === "idle") return null;
    if (embedStatus === "embedding") return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.72rem", color: "var(--text-muted)", padding: "6px 16px 0" }}>
        <Loader2 size={11} className="animate-spin" style={{ color: "var(--accent-clay)" }} />
        Indexing document for AI chat...
      </div>
    );
    if (embedStatus === "done") return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.72rem", color: "var(--accent-forest)", padding: "6px 16px 0" }}>
        <CheckCircle2 size={11} />
        Document indexed — chat is live!
      </div>
    );
    if (embedStatus === "error") return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.72rem", color: "var(--accent-clay)", padding: "6px 16px 0" }}>
        <AlertCircle size={11} />
        {embedError ?? "Indexing failed — chat in demo mode"}
      </div>
    );
    return null;
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "300px 1fr",
        gridTemplateRows: "1fr auto",
        gap: 12,
        height: "calc(100vh - 100px)",
        padding: "84px 16px 16px",
        maxWidth: 1400,
        margin: "0 auto",
      }}
    >
      {/* ── LEFT PANEL ── */}
      <div
        className="panel-card animate-scale-in"
        style={{ display: "flex", flexDirection: "column", overflow: "hidden", gridRow: "1 / 3" }}
      >
        {/* Left tab bar */}
        <div
          style={{
            display: "flex",
            background: "rgba(26,24,22,0.04)",
            borderBottom: "1px solid rgba(255,255,255,0.4)",
            padding: "6px 8px 0",
            gap: 2,
          }}
        >
          {(["outline", "chat"] as LeftTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setLeftTab(tab)}
              style={{
                flex: 1,
                padding: "8px 4px",
                border: "none",
                background: leftTab === tab ? "rgba(255,255,255,0.8)" : "transparent",
                borderRadius: "8px 8px 0 0",
                cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: leftTab === tab ? "var(--accent-forest)" : "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
                transition: "all 0.2s ease",
                position: "relative",
              }}
              id={`left-tab-${tab}`}
            >
              {tab === "outline" ? <List size={13} /> : <MessageSquare size={13} />}
              {tab === "outline" ? "Outline" : "AI Chat"}
              {/* Embedding spinner badge on chat tab */}
              {tab === "chat" && embedStatus === "embedding" && (
                <span style={{ position: "absolute", top: 4, right: 4, width: 6, height: 6, borderRadius: "50%", background: "var(--accent-clay)", animation: "pulse-glow 1.5s infinite" }} />
              )}
              {tab === "chat" && embedStatus === "done" && (
                <span style={{ position: "absolute", top: 4, right: 4, width: 6, height: 6, borderRadius: "50%", background: "#22c55e" }} />
              )}
            </button>
          ))}
        </div>

        {/* Left tab content */}
        <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {leftTab === "outline" ? (
            <>
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <OutlineTree
                  headings={document.headings}
                  selectedSections={selectedSections}
                  exportMode={exportMode}
                  onSelectionChange={setSelectedSections}
                  onExportModeChange={setExportMode}
                  wordCount={document.wordCount}
                />
              </div>
              <div className="divider" style={{ margin: "0 12px" }} />
              <ExportControls
                markdown={currentMarkdown}
                headings={document.headings}
                selectedSections={selectedSections}
                exportMode={exportMode}
                styleConfig={styleConfig}
                documentTitle={document.title}
                onFormatChange={setExportFormat}
                exportFormat={exportFormat}
              />
            </>
          ) : (
            <>
              <EmbedIndicator />
              <ChatBot
                isEnabled={isApiEnabled}
                documentId={documentId}
                onStyleCommand={handleStyleCommand}
                documentTitle={document.title}
              />
            </>
          )}
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div
        className="panel-right animate-scale-in delay-100"
        style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}
      >
        {/* Right tab bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 20px",
            borderBottom: "1px solid rgba(26,24,22,0.07)",
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: "'Instrument Serif', serif",
                fontStyle: "italic",
                fontSize: "1.3rem",
                color: "var(--accent-forest)",
                lineHeight: 1.2,
                maxWidth: 500,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {document.title}
            </h1>
            <p style={{ fontSize: "0.75rem", color: "var(--text-subtle)", marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
              {document.format.toUpperCase()} · {document.wordCount.toLocaleString()} words
              {embedStatus === "embedding" && (
                <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--accent-clay)" }}>
                  <Loader2 size={10} className="animate-spin" /> indexing…
                </span>
              )}
              {embedStatus === "done" && (
                <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#22c55e" }}>
                  <CheckCircle2 size={10} /> indexed
                </span>
              )}
            </p>
          </div>

          {/* View mode toggle */}
          <div
            style={{
              display: "flex",
              background: "rgba(26,24,22,0.05)",
              borderRadius: 10,
              padding: 3,
              gap: 2,
            }}
          >
            {(["preview", "edit"] as RightTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setRightTab(tab)}
                style={{
                  padding: "6px 14px",
                  border: "none",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  transition: "all 0.2s ease",
                  background: rightTab === tab ? "white" : "transparent",
                  color: rightTab === tab ? "var(--text-charcoal)" : "var(--text-muted)",
                  boxShadow: rightTab === tab ? "0 1px 6px rgba(26,24,22,0.1)" : "none",
                }}
                id={`right-tab-${tab}`}
              >
                {tab === "preview" ? <Eye size={13} /> : <Edit3 size={13} />}
                {tab === "preview" ? "Preview" : "Edit"}
              </button>
            ))}
          </div>
        </div>

        {/* Content area */}
        <div style={{ flex: 1, overflow: "auto", padding: "24px 36px" }}>
          {rightTab === "preview" ? (
            <div className="markdown-preview">
              <ReactMarkdown>{currentMarkdown}</ReactMarkdown>
            </div>
          ) : (
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              style={{
                width: "100%",
                height: "100%",
                minHeight: 400,
                border: "none",
                outline: "none",
                resize: "none",
                fontFamily: "'Courier New', monospace",
                fontSize: "0.875rem",
                lineHeight: 1.7,
                color: "var(--text-charcoal)",
                background: "transparent",
              }}
              placeholder="Your document markdown content..."
              aria-label="Markdown editor"
              id="markdown-editor"
            />
          )}
        </div>
      </div>
    </div>
  );
}
