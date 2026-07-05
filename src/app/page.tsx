"use client";

import { useState } from "react";
import { ParsedDocument } from "@/types";
import Header from "@/components/Header";
import UploadZone from "@/components/UploadZone";
import WorkspacePanel from "@/components/WorkspacePanel";
import Image from "next/image";
import { ArrowRight, Layers, Wand2, MessageSquare, Lock } from "lucide-react";

export default function Home() {
  const [document, setDocument] = useState<ParsedDocument | null>(null);

  const handleDocumentParsed = (doc: ParsedDocument) => {
    setDocument(doc);
  };

  const handleReset = () => {
    setDocument(null);
  };

  if (document) {
    return (
      <>
        <Header onReset={handleReset} showReset />
        <WorkspacePanel document={document} />
      </>
    );
  }

  return (
    <>
      <Header />

      {/* ── LANDING PAGE ── */}
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Ambient background blobs */}
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            top: "10%",
            right: "-5%",
            width: 500,
            height: 500,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(168,90,56,0.08) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            bottom: "5%",
            left: "-5%",
            width: 400,
            height: 400,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(30,54,42,0.07) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        {/* Hero section */}
        <section
          style={{
            paddingTop: "120px",
            paddingBottom: "40px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 24,
            maxWidth: 680,
            padding: "120px 24px 40px",
          }}
        >
          {/* Eyebrow badge */}
          <div className="badge badge-clay animate-fade-in" style={{ gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent-clay)", display: "inline-block" }} />
            Open-source · Client-First · Zero Upload
          </div>

          {/* Main headline */}
          <h1
            className="animate-fade-in-up delay-100"
            style={{
              fontFamily: "'Instrument Serif', serif",
              fontSize: "clamp(2.4rem, 6vw, 4rem)",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--accent-forest)",
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
            }}
          >
            Convert, split & style
            <br />
            <span style={{ color: "var(--accent-clay)" }}>documents with AI</span>
          </h1>

          <p
            className="animate-fade-in-up delay-200"
            style={{
              fontSize: "1.05rem",
              color: "var(--text-muted)",
              lineHeight: 1.7,
              maxWidth: 500,
            }}
          >
            Upload a <strong>.docx</strong>, <strong>.pdf</strong>, or <strong>.md</strong> file.
            Get an interactive outline, export custom sections, and style your document
            using natural language — all in your browser.
          </p>

          {/* Hero graphic — retro mac */}
          <div
            className="animate-fade-in-up delay-300 animate-float"
            style={{ position: "relative", width: 280, height: 280 }}
          >
            <Image
              src="/retro-mac.png"
              alt="Retro Macintosh computer displaying green code — DocCraft AI hero"
              fill
              style={{ objectFit: "contain", filter: "drop-shadow(0 24px 48px rgba(30,54,42,0.2))" }}
              priority
            />
          </div>

          {/* Upload zone */}
          <div className="animate-fade-in-up delay-400" style={{ width: "100%" }}>
            <UploadZone onDocumentParsed={handleDocumentParsed} />
          </div>
        </section>

        {/* Feature strip */}
        <section
          style={{
            width: "100%",
            maxWidth: 960,
            padding: "0 24px 80px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 16,
          }}
        >
          {[
            {
              icon: <Layers size={20} style={{ color: "var(--accent-forest)" }} />,
              title: "Visual Section Router",
              desc: "Cherry-pick exactly which sections to export. Split a 100-page doc into granular files.",
            },
            {
              icon: <Wand2 size={20} style={{ color: "var(--accent-clay)" }} />,
              title: "Style-via-Prompt",
              desc: "Type \"make headings blue, Georgia font\" and download a perfectly styled DOCX or PDF.",
            },
            {
              icon: <MessageSquare size={20} style={{ color: "var(--accent-forest)" }} />,
              title: "Chat with Doc",
              desc: "Ask questions, summarize sections, fix grammar — all powered by Gemini RAG.",
            },
            {
              icon: <Lock size={20} style={{ color: "var(--accent-clay)" }} />,
              title: "Private by Design",
              desc: "All parsing runs in your browser. Your file never leaves your device unless you enable AI.",
            },
          ].map((feat, i) => (
            <div
              key={feat.title}
              className={`glass glass-hover animate-fade-in-up`}
              style={{
                borderRadius: 16,
                padding: "20px",
                animationDelay: `${i * 80 + 500}ms`,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.6)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid rgba(255,255,255,0.7)",
                }}
              >
                {feat.icon}
              </div>
              <h3
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontWeight: 700,
                  fontSize: "0.9rem",
                  color: "var(--text-charcoal)",
                }}
              >
                {feat.title}
              </h3>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", lineHeight: 1.6 }}>{feat.desc}</p>
            </div>
          ))}
        </section>

        {/* Footer */}
        <footer
          style={{
            width: "100%",
            borderTop: "1px solid rgba(26,24,22,0.08)",
            padding: "20px 24px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)" }}>
            DocCraft AI · Open source · Built with Next.js, Gemini & love
          </span>
        </footer>
      </main>
    </>
  );
}
