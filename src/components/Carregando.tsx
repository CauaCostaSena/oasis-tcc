import Spark from "@/components/ui/spark";

/** Versão de botão: faísca pequena ao lado do texto da ação em andamento ("Salvando", "Buscando"). */
export function Pendente({ texto = "Carregando" }: { texto?: string }) {
  return (
    <>
      <Spark size={16} /> {texto}
    </>
  );
}

/** Mostrado enquanto algo demora (páginas buscando dados, ações em andamento): a faísca e "Carregando". */
export default function Carregando({ tamanho = 44, texto = "Carregando", className = "min-h-[40vh]" }: { tamanho?: number; texto?: string; className?: string; cards?: number }) {
  return (
    <div role="status" className={`carregando ${className}`}>
      <Spark size={tamanho} />
      <small>{texto}</small>
    </div>
  );
}
