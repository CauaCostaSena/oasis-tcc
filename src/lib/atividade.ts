// Contas do mapa de atividade (calendário de contribuições do GitHub). Sem dependências: testado em logica.test.mjs.

export type DiaAtividade = { data: string; total: number; semana: number }; // semana: 0 = domingo
export type RepoAtividade = { repo: string; url: string; commits: number; inicio: string; fim: string };
export type Atividade = { dias: DiaAtividade[]; total: number; repos: RepoAtividade[] };

export const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-03" -> "mar/26" */
export const rotuloMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`;

/** Dias corridos entre duas datas ISO, contando o primeiro e o último. */
export const diasEntre = (inicio: string, fim: string) =>
  Math.round((Date.parse(fim.slice(0, 10)) - Date.parse(inicio.slice(0, 10))) / 86_400_000) + 1;

export function resumoAtividade(dias: DiaAtividade[]) {
  const porSemana = [0, 0, 0, 0, 0, 0, 0];
  const porMes = new Map<string, number>();
  let total = 0, ativos = 0, sequencia = 0, maiorSequencia = 0;
  for (const d of dias) {
    total += d.total;
    porSemana[d.semana] += d.total;
    porMes.set(d.data.slice(0, 7), (porMes.get(d.data.slice(0, 7)) ?? 0) + d.total);
    if (d.total > 0) {
      ativos++;
      maiorSequencia = Math.max(maiorSequencia, ++sequencia);
    } else sequencia = 0;
  }
  const topo = (valores: number[]) => (total ? valores.indexOf(Math.max(...valores)) : null);
  const meses = [...porMes];
  const iMes = topo(meses.map(([, v]) => v));
  return {
    total,
    ativos,
    maiorSequencia,
    porSemana,
    diaSemanaTop: topo(porSemana),
    mesTop: iMes === null ? null : meses[iMes][0],
    porMes: meses,
  };
}

/** Intensidade da célula (0 a 4) em relação ao dia mais ativo da pessoa. */
export const nivel = (total: number, max: number) => (total <= 0 || max <= 0 ? 0 : Math.min(4, Math.ceil((4 * total) / max)));
