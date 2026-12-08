// Planos, preços e contas da assinatura simulada. Sem dependências: usado na landing, no cadastro e no servidor,
// e testado em logica.test.mjs. Os limites também estão no banco (tabela Plano), que é quem vale na hora de barrar.

export const PLANOS = {
  Gratuito: {
    mensalCentavos: 0,
    itens: ["20 buscas por mês", "10 favoritos", "2 perfis de recrutador", "Comparação de até 2 candidatos"],
  },
  Profissional: {
    mensalCentavos: 12990,
    itens: ["200 buscas por mês", "100 favoritos", "10 perfis de recrutador", "Comparação de até 4 candidatos"],
  },
  Empresarial: {
    mensalCentavos: 19999,
    itens: ["Buscas ilimitadas", "Favoritos ilimitados", "Perfis de recrutador ilimitados", "Comparação de até 6 candidatos", "Suporte prioritário"],
  },
} as const;

export type NomePlano = keyof typeof PLANOS;
export type Periodo = "mensal" | "anual";

export const ehPlano = (v: unknown): v is NomePlano => typeof v === "string" && v in PLANOS;
export const ehPeriodo = (v: unknown): v is Periodo => v === "mensal" || v === "anual";
export const pago = (p: NomePlano) => PLANOS[p].mensalCentavos > 0;

/** Anual = 12 meses com 20% de desconto. */
export const precoCentavos = (p: NomePlano, per: Periodo) =>
  per === "anual" ? Math.round(PLANOS[p].mensalCentavos * 12 * 0.8) : PLANOS[p].mensalCentavos;

export const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Soma 1 mês ou 12 meses; dia 31 vira o último dia do mês de destino (31/01 + 1 mês = 28 ou 29/02). */
export function somarPeriodo(d: Date, per: Periodo): Date {
  const meses = per === "anual" ? 12 : 1;
  const r = new Date(d);
  r.setDate(1);
  r.setMonth(r.getMonth() + meses);
  const ultimo = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(d.getDate(), ultimo));
  return r;
}

/** Cartão de teste: 13 a 19 dígitos que passam no dígito verificador (Luhn). */
export function cartaoValido(numero: string): boolean {
  const n = numero.replace(/\D/g, "");
  if (n.length < 13 || n.length > 19) return false;
  let soma = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    soma += d;
  }
  return soma % 10 === 0;
}

/** Validade "MM/AA" ainda não vencida (vale até o fim do mês). */
export function validadeOk(mmaa: string, agora = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(mmaa.trim());
  if (!m) return false;
  const mes = Number(m[1]);
  if (mes < 1 || mes > 12) return false;
  return new Date(2000 + Number(m[2]), mes, 1) > agora;
}

export type Assinatura = { plano: NomePlano; periodo: Periodo | null; planoAte: Date | null; proximo: { plano: NomePlano; periodo: Periodo } | null };

/**
 * Aplica os vencimentos até `agora`: no fim do período entra o plano agendado (ou renova o mesmo).
 * Cada renovação paga vira uma cobrança simulada; o Gratuito encerra a assinatura.
 */
export function vencer(a: Assinatura, agora: Date): { assinatura: Assinatura; cobrancas: { plano: NomePlano; periodo: Periodo; valorCentavos: number; inicio: Date }[] } {
  const cobrancas = [];
  let s = a;
  // Limite de voltas só por segurança (uma conta esquecida por anos não trava a página).
  for (let i = 0; i < 60 && s.planoAte && s.planoAte <= agora; i++) {
    const prox = s.proximo ?? (s.periodo ? { plano: s.plano, periodo: s.periodo } : null);
    if (!prox || !pago(prox.plano)) {
      s = { plano: "Gratuito", periodo: null, planoAte: null, proximo: null };
      break;
    }
    cobrancas.push({ ...prox, valorCentavos: precoCentavos(prox.plano, prox.periodo), inicio: s.planoAte });
    s = { plano: prox.plano, periodo: prox.periodo, planoAte: somarPeriodo(s.planoAte, prox.periodo), proximo: null };
  }
  return { assinatura: s, cobrancas };
}
