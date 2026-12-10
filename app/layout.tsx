import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "UniCare — AI-Powered Student Support Portal",
  description:
    "One Portal. Every Student Need. Faster Support. AI-powered university support portal with intelligent 12-department routing, guided problem solver, knowledge base, and real-time ticket tracking.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/css/styles.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
