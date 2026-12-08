import "server-only";
import { db } from "./db";
import { ehPeriodo, ehPlano, vencer, type Assinatura } from "./planos";

type EmpresaPlano = {
  id: number;
  planoAte: Date | null;
  periodo: string | null;
  plano: { nome: string };
  proximoPlano: { nome: string } | null;
  proximoPeriodo: string | null;
};

/**
 * Se o período pago venceu, renova (cobrança simulada com o último método usado), troca para o plano agendado
 * ou volta ao Gratuito. Devolve true quando mudou algo, para quem chamou ler a empresa de novo.
 */
export async function sincronizarAssinatura(e: EmpresaPlano, agora = new Date()): Promise<boolean> {
  if (!e.planoAte || e.planoAte > agora || !ehPlano(e.plano.nome)) return false;
  const atual: Assinatura = {
    plano: e.plano.nome,
    periodo: ehPeriodo(e.periodo) ? e.periodo : null,
    planoAte: e.planoAte,
    proximo: e.proximoPlano && ehPlano(e.proximoPlano.nome) && ehPeriodo(e.proximoPeriodo) ? { plano: e.proximoPlano.nome, periodo: e.proximoPeriodo } : null,
  };
  const { assinatura: s, cobrancas } = vencer(atual, agora);
  const ultimo = await db.pagamento.findFirst({ where: { empresaId: e.id }, orderBy: { id: "desc" } });
  const plano = await db.plano.findUniqueOrThrow({ where: { nome: s.plano } });
  // Duas leituras ao mesmo tempo (layout e página) não podem renovar duas vezes: só quem ainda acha o
  // planoAte antigo grava; a outra não muda nada e só relê.
  await db.$transaction(async (tx) => {
    const { count } = await tx.empresa.updateMany({
      where: { id: e.id, planoAte: e.planoAte },
      data: { planoId: plano.id, periodo: s.periodo, planoAte: s.planoAte, proximoPlanoId: null, proximoPeriodo: null },
    });
    if (count !== 1) return;
    await tx.pagamento.createMany({
      data: cobrancas.map((c) => ({
        empresaId: e.id,
        plano: c.plano,
        periodo: c.periodo,
        valorCentavos: c.valorCentavos,
        metodo: ultimo?.metodo ?? "cartao",
        detalhe: ultimo?.detalhe,
        renovacao: true,
        criadoEm: c.inicio,
      })),
    });
  });
  return true;
}
