import { DIAS_SEMANA, diasEntre, nivel, resumoAtividade, rotuloMes, type Atividade } from "@/lib/atividade";

// Mapa de atividade (calendário de contribuições do GitHub) e comparação de vários candidatos.
// Cada candidato usa a cor fixa da série (ordem em que entrou na comparação); a intensidade é a mesma cor mais forte.

export type ItemAtividade = { login: string; nome: string; atividade: Atividade };

const CELULA = 10;
const PASSO = 13;
const OPACIDADE = [0, 30, 55, 78, 100]; // % da cor da série por nível

const dataCurta = (iso: string) => new Date(iso.slice(0, 10) + "T12:00:00Z").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
const pct = (v: number, t: number) => (t ? Math.round((v / t) * 100) : 0);

/** Calendário de 1 ano: colunas = semanas, linhas = domingo a sábado. Passar o mouse mostra o dia. */
export function MapaAtividade({ dias, cor }: { dias: Atividade["dias"]; cor: string }) {
  if (dias.length === 0) return <p className="text-sm text-muted">Sem dados de atividade.</p>;
  const max = Math.max(...dias.map((d) => d.total));
  const offset = dias[0].semana; // o primeiro dia nem sempre é domingo
  const semanas = Math.ceil((dias.length + offset) / 7);
  // Rótulo de mês na coluna da semana em que o mês começa.
  const meses: { x: number; texto: string }[] = [];
  dias.forEach((d, i) => {
    if (d.data.slice(8) === "01") meses.push({ x: Math.floor((i + offset) / 7) * PASSO, texto: rotuloMes(d.data.slice(0, 7)).split("/")[0] });
  });
  const largura = 26 + semanas * PASSO;
  return (
    <svg viewBox={`0 0 ${largura} ${7 * PASSO + 18}`} width={largura} className="block max-w-none" role="img" aria-label="Mapa de contribuições do último ano">
      {meses.map((m) => (
        <text key={m.x} x={26 + m.x} y={10} className="fill-[var(--muted)] text-[10px]">
          {m.texto}
        </text>
      ))}
      {[1, 3, 5].map((s) => (
        <text key={s} x={0} y={18 + s * PASSO + 9} className="fill-[var(--muted)] text-[9px]">
          {DIAS_SEMANA[s]}
        </text>
      ))}
      {dias.map((d, i) => {
        const n = nivel(d.total, max);
        return (
          <rect
            key={d.data}
            x={26 + Math.floor((i + offset) / 7) * PASSO}
            y={18 + ((i + offset) % 7) * PASSO}
            width={CELULA}
            height={CELULA}
            rx={2}
            fill={n ? `color-mix(in srgb, ${cor} ${OPACIDADE[n]}%, var(--surface-2))` : "var(--surface-2)"}
          >
            <title>{`${dataCurta(d.data)}: ${d.total} ${d.total === 1 ? "contribuição" : "contribuições"}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}

function Legenda({ itens }: { itens: ItemAtividade[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {itens.map((it, i) => (
        <li key={it.login} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--serie-${i + 1})` }} aria-hidden />
          {it.nome}
        </li>
      ))}
    </ul>
  );
}

/** Seção da comparação: mapas lado a lado, resumo, dias da semana e tempo em cada projeto. */
export function AtividadeComparada({ itens }: { itens: ItemAtividade[] }) {
  const resumos = itens.map((it) => resumoAtividade(it.atividade.dias));
  const linhas: [string, (r: (typeof resumos)[number]) => string][] = [
    ["Contribuições no último ano", (r) => r.total.toLocaleString("pt-BR")],
    ["Dias com atividade", (r) => `${r.ativos} de 365`],
    ["Maior sequência de dias seguidos", (r) => `${r.maiorSequencia} ${r.maiorSequencia === 1 ? "dia" : "dias"}`],
    ["Dia da semana mais ativo", (r) => (r.diaSemanaTop === null ? "—" : DIAS_SEMANA[r.diaSemanaTop])],
    ["Mês mais ativo", (r) => (r.mesTop ? rotuloMes(r.mesTop) : "—")],
  ];
  const ini = itens.find((it) => it.atividade.dias.length)?.atividade.dias[0]?.data;
  const fim = itens.find((it) => it.atividade.dias.length)?.atividade.dias.at(-1)?.data;
  const total = ini && fim ? diasEntre(ini, fim) : 365;
  const posicao = (iso: string) => (ini ? Math.min(100, Math.max(0, ((diasEntre(ini, iso) - 1) / total) * 100)) : 0);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Atividade no GitHub (último ano)</h2>
        <p className="subtitulo mt-1">
          Contribuições públicas: commits, pull requests, issues e revisões. Mostra quando a pessoa esteve ativa, não a qualidade do trabalho.
        </p>
      </div>

      <div className="card space-y-5 overflow-x-auto p-5">
        {itens.map((it, i) => (
          <div key={it.login}>
            <p className="mb-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--serie-${i + 1})` }} aria-hidden />
              <span className="font-semibold">{it.nome}</span>
              <span className="text-muted">{resumos[i].total.toLocaleString("pt-BR")} contribuições</span>
            </p>
            <MapaAtividade dias={it.atividade.dias} cor={`var(--serie-${i + 1})`} />
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[32rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="p-3 font-medium text-muted">Resumo</th>
              {itens.map((it, i) => (
                <th key={it.login} className="p-3 font-semibold">
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: `var(--serie-${i + 1})` }} aria-hidden />
                  {it.nome}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map(([rotulo, valor]) => (
              <tr key={rotulo} className="border-b border-border last:border-0">
                <th className="p-3 text-left font-normal text-muted">{rotulo}</th>
                {resumos.map((r, i) => (
                  <td key={itens[i].login} className="num p-3 font-mono">
                    {valor(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">Em que dias da semana cada um mais contribui</h3>
            <p className="text-xs text-muted">Parte das contribuições de cada pessoa que caiu em cada dia (soma 100% por pessoa).</p>
          </div>
          {itens.length > 1 && <Legenda itens={itens} />}
        </div>
        <ul className="mt-4 space-y-3">
          {DIAS_SEMANA.map((dia, d) => (
            <li key={dia} className="grid grid-cols-[2.5rem_1fr] items-center gap-3">
              <span className="text-sm text-muted">{dia}</span>
              <span className="space-y-[2px]">
                {itens.map((it, i) => {
                  const v = pct(resumos[i].porSemana[d], resumos[i].total);
                  return (
                    <span key={it.login} className="flex items-center gap-2" title={`${it.nome}: ${v}% às ${dia.toLowerCase()}s`}>
                      <span className="h-2 rounded-r-[4px]" style={{ width: `${Math.min(100, Math.max(v, 0.5) * 2)}%`, background: `var(--serie-${i + 1})` }} />
                      <span className="num font-mono text-[11px] text-muted">{v}%</span>
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold">Por quanto tempo contribuiu em cada projeto</h3>
        <p className="text-xs text-muted">
          Do primeiro ao último commit no último ano, nos repositórios com mais commits (até 8 por pessoa). A barra mostra o período dentro do ano.
        </p>
        <div className="mt-4 space-y-6">
          {itens.map((it, i) => (
            <div key={it.login}>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--serie-${i + 1})` }} aria-hidden />
                {it.nome}
              </p>
              {it.atividade.repos.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Nenhum commit público no último ano.</p>
              ) : (
                <ul className="mt-2 space-y-2.5">
                  {it.atividade.repos.map((r) => {
                    const a = posicao(r.inicio);
                    const b = posicao(r.fim);
                    const dias = diasEntre(r.inicio, r.fim);
                    return (
                      <li key={r.repo} className="grid gap-1 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-center sm:gap-3">
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="truncate text-sm text-primary hover:underline" title={r.repo}>
                          {r.repo}
                        </a>
                        <span>
                          <span className="relative block h-2 rounded-full bg-surface-2">
                            <span
                              className="absolute inset-y-0 rounded-full"
                              style={{ left: `${a}%`, width: `max(4px, ${b - a}%)`, background: `var(--serie-${i + 1})` }}
                            />
                          </span>
                          <span className="mt-1 block text-[11px] text-muted">
                            {r.commits} commits · {dias} {dias === 1 ? "dia" : "dias"} ({dataCurta(r.inicio)} a {dataCurta(r.fim)})
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
