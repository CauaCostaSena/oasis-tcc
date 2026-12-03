import type { Metadata } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import { Toaster } from "sonner";
import AvisosCampo from "@/components/AvisosCampo";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Oásis — encontre desenvolvedores pelo GitHub",
  description:
    "Plataforma para empresas pesquisarem, compararem e organizarem desenvolvedores a partir de dados públicos do GitHub.",
};

// Aplica o tema salvo antes da primeira pintura, para não piscar o tema errado.
// "sistema" segue o aparelho, inclusive se ele trocar com a página aberta. Mesma regra de lib/tema.ts.
const TEMA = `try{var q=matchMedia("(prefers-color-scheme: light)"),d=document.documentElement,a=function(){var t=localStorage.getItem("tema");if(t==="claro"||(t==="sistema"&&q.matches))d.dataset.tema="claro";else delete d.dataset.tema};a();q.addEventListener("change",function(){if(localStorage.getItem("tema")==="sistema")a()})}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
        {children}
        {/* Acima do dock do app (que ocupa o centro de baixo). */}
        <AvisosCampo />
        <Toaster position="bottom-right" closeButton offset={{ bottom: "7.5rem", right: "1rem" }} mobileOffset={{ bottom: "6.5rem" }} />
      </body>
    </html>
  );
}
