import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import { ColdEmailCrowdHero } from "@/components/ui/cold-email-crowd-hero";

// A landing é só a abertura (pedido do usuário em 02/12/2026), com as fontes do componente original.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jb", subsets: ["latin"], weight: ["400", "500"] });
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"] });

export default function Home() {
  return <ColdEmailCrowdHero className={`${inter.variable} ${mono.variable} ${serif.variable}`} />;
}
