import { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import Carregando from "@/components/Carregando";
import { AgendarPlano } from "@/components/AdminForms";
import EscolhaPlano from "@/components/EscolhaPlano";
import { db } from "@/lib/db";
import { reais } from "@/lib/planos";
import { adminAtual } from "@/lib/session";

export const metadata = { title: "Plano — Administração Oásis" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function Plano({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Plano</h1>
      <p className="subtitulo mt-2">Assinatura mensal ou anual. A cobrança é uma simulação: nenhum valor é cobrado.</p>
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const data = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
const METODO: Record<string, string> = { cartao: "Cartão", boleto: "Boleto", pix: "Pix" };

async function Conteudo({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const empresa = await adminAtual();
  const pagamentos = await db.pagamento.findMany({ where: { empresaId: empresa.id }, orderBy: { criadoEm: "desc" }, take: 24 });
  const ativo = empresa.planoAte && empresa.periodo;
  const depois = empresa.proximoPlano
    ? empresa.proximoPlano.nome === "Gratuito"
      ? "volta para o Gratuito (assinatura cancelada)"
      : `muda para o ${empresa.proximoPlano.nome} ${empresa.proximoPeriodo}`
    : "renova automaticamente";

  return (
    <>
      {sp.pago && (
        <p role="status" className="card mt-6 flex items-center gap-2 border-primary p-4 text-sm">
          <CheckCircle2 size={18} className="text-primary" /> Pagamento simulado aprovado. O plano já está valendo.
        </p>
      )}

      <section className="card mt-6 p-5">
        <p className="text-sm text-muted">Plano atual</p>
        <p className="display mt-1 text-3xl font-bold">
          {empresa.plano.nome}
          {ativo && <span className="ml-2 font-sans text-base font-normal text-muted">{empresa.periodo}</span>}
        </p>
        {ativo ? (
          <p className="mt-2 text-sm">
            Pago até <strong>{data(empresa.planoAte!)}</strong>. Nessa data o plano {depois}.
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">Sem cobrança. Escolha um plano pago abaixo quando quiser.</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold">{ativo ? "Próximo período" : "Mudar de plano"}</h2>
        <p className="subtitulo mt-1">
          {ativo
            ? "O período já pago não muda. Escolha o que vale depois dele: o mesmo plano renova, outro plano entra no lugar, o Gratuito cancela."
            : "Planos pagos vão para a tela de pagamento."}
        </p>
        <div className="card mt-4 p-5">
          {ativo ? (
            <AgendarPlano plano={empresa.proximoPlano?.nome ?? empresa.plano.nome} periodo={empresa.proximoPeriodo ?? empresa.periodo!} />
          ) : (
            <form action="/admin/pagamento" className="space-y-4">
              <EscolhaPlano />
              <button className="btn btn-primary">Ir para o pagamento</button>
            </form>
          )}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold">Pagamentos</h2>
        {pagamentos.length === 0 ? (
          <p className="card mt-4 p-6 text-center text-sm text-muted">Nenhum pagamento ainda.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3 font-medium">Data</th>
                  <th className="p-3 font-medium">Plano</th>
                  <th className="p-3 font-medium">Forma</th>
                  <th className="p-3 font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {pagamentos.map((p) => (
                  <tr key={p.id} className="border-b border-border last:border-0">
                    <td className="p-3">{p.criadoEm.toLocaleDateString("pt-BR")}</td>
                    <td className="p-3">
                      {p.plano} {p.periodo}
                      {p.renovacao && <span className="ml-2 text-xs text-muted">renovação</span>}
                    </td>
                    <td className="p-3 text-muted">{p.metodo === "cartao" ? `${METODO.cartao} ${p.detalhe ?? ""}` : METODO[p.metodo] ?? p.metodo}</td>
                    <td className="num p-3 font-mono">{reais(p.valorCentavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
