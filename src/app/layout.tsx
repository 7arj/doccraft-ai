import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DocCraft AI — Document Conversion & AI Styling Platform",
  description:
    "Convert, split, and style DOCX, PDF, and Markdown documents with AI. Use natural language to control formatting, chat with your documents, and export with custom styling.",
  keywords: "document converter, DOCX to PDF, markdown converter, AI document editor, document splitter",
  openGraph: {
    title: "DocCraft AI",
    description: "AI-powered document conversion, segmentation, and styling platform",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {/* Grain overlay for organic texture */}
        <div className="grain-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
