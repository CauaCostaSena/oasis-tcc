// Contas dos relatórios. Sem dependências: testado em logica.test.mjs.

export const PERIODOS = { "30": 30, "90": 90, "365": 365 } as const;
export type Periodo = keyof typeof PERIODOS;

/** Intervalos do gráfico: por dia em 30 dias, por semana em 90, por mês (30 dias) em 365. */
export const passoDoPeriodo = (dias: number) => (dias <= 30 ? 1 : dias <= 90 ? 7 : 30);

/** Conta as datas em `n` intervalos de `passo` dias, terminando em `fim` (o último intervalo é o mais recente). */
export function agrupar(datas: Date[], fim: Date, passo: number, n: number) {
  const contas = new Array<number>(n).fill(0);
  const ms = passo * 86_400_000;
  for (const d of datas) {
    const i = n - 1 - Math.floor((fim.getTime() - d.getTime()) / ms);
    if (i >= 0 && i < n) contas[i]++;
  }
  return contas;
}

/** "a de b" em porcentagem inteira; sem base, null (não 0, para não parecer queda). */
export const conversao = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
