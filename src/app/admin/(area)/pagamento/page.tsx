import { Suspense } from "react";
import { redirect } from "next/navigation";
import Carregando from "@/components/Carregando";
import { FormPagamento } from "@/components/AdminForms";
import { ehPeriodo, ehPlano, pago, PLANOS, precoCentavos, reais, somarPeriodo } from "@/lib/planos";
import { adminAtual } from "@/lib/session";

export const metadata = { title: "Pagamento — Administração Oásis" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function Pagamento({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Pagamento</h1>
      <p className="subtitulo mt-2">Simulação: nenhum valor é cobrado e os dados do cartão não são guardados (só os 4 últimos números).</p>
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: SP }) {
  const { plano, periodo } = await searchParams;
  const empresa = await adminAtual();
  if (!ehPlano(plano) || !ehPeriodo(periodo) || !pago(plano)) redirect("/admin/plano");
  // Com período pago em andamento não se paga de novo: a troca é agendada na tela do plano.
  if (empresa.planoAte && empresa.planoAte > new Date()) redirect("/admin/plano");
  const valor = precoCentavos(plano, periodo);

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-[1fr_16rem]">
      <section className="card p-5">
        <FormPagamento plano={plano} periodo={periodo} valor={valor} />
      </section>
      <aside className="card h-fit p-5 text-sm">
        <p className="text-muted">Resumo</p>
        <p className="display mt-1 text-2xl font-bold">{plano}</p>
        <p className="text-muted">{periodo === "anual" ? "Anual, 20% mais barato" : "Mensal"}</p>
        <ul className="mt-4 space-y-1 text-muted">
          {PLANOS[plano].itens.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <p className="mt-4 border-t border-border pt-4">
          Total <span className="num float-right font-mono font-semibold">{reais(valor)}</span>
        </p>
        <p className="mt-2 text-xs text-muted">Vale até {somarPeriodo(new Date(), periodo).toLocaleDateString("pt-BR")} e renova sozinho, a menos que você cancele na tela do plano.</p>
      </aside>
    </div>
  );
}
