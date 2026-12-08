import { Suspense } from "react";
import { ExternalLink, Info } from "lucide-react";
import Carregando from "@/components/Carregando";
import { NeonCheckbox } from "@/components/Controles";
import { db } from "@/lib/db";
import { agrupar, conversao, passoDoPeriodo, PERIODOS, type Periodo } from "@/lib/relatorios";
import { adminAtual } from "@/lib/session";
import { RESULTADOS, type Resultado } from "@/lib/visibilidade";

export const metadata = { title: "Relatórios — Administração Oásis" };

// Cada série tem cor fixa (não muda quando outra é desligada).
const SERIES = {
  buscas: { rotulo: "Buscas", cor: "var(--serie-1)" },
  salvos: { rotulo: "Candidatos salvos", cor: "var(--serie-2)" },
  contatos: { rotulo: "Tentativas de contato", cor: "var(--serie-3)" },
  entrevistas: { rotulo: "Entrevistas", cor: "var(--serie-4)" },
} as const;
type Serie = keyof typeof SERIES;

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function Relatorios({ searchParams }: { searchParams: SP }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const lista = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

async function Conteudo({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const empresa = await adminAtual();
  const periodo: Periodo = (typeof sp.p === "string" && sp.p in PERIODOS ? sp.p : "90") as Periodo;
  const dias = PERIODOS[periodo];
  const rec = empresa.recrutadores.find((r) => String(r.id) === sp.r);
  const pedidas = lista(sp.s).filter((s): s is Serie => s in SERIES);
  const series: Serie[] = pedidas.length ? pedidas : ["buscas", "salvos", "contatos"];

  const agora = new Date();
  const inicio = new Date(agora.getTime() - dias * 86_400_000);
  const filtro = { empresaId: empresa.id, criadoEm: { gte: inicio }, ...(rec ? { recrutadorId: rec.id } : {}) };
  const [buscas, salvos, contatos] = await Promise.all([
    db.busca.findMany({ where: filtro, select: { criadoEm: true, recrutadorId: true } }),
    db.favorito.findMany({ where: filtro, select: { criadoEm: true, recrutadorId: true } }),
    db.contato.findMany({ where: filtro, include: { recrutador: true, alteradoPor: true }, orderBy: { criadoEm: "desc" } }),
  ]);

  // Resumo de hoje e dos últimos 7 dias (não depende do período escolhido).
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const semana = new Date(hoje.getTime() - 6 * 86_400_000);
  const recente = { empresaId: empresa.id, criadoEm: { gte: semana }, ...(rec ? { recrutadorId: rec.id } : {}) };
  const [buscas7, salvos7, contatos7, nasPastas] = await Promise.all([
    db.busca.findMany({ where: recente, select: { criadoEm: true } }),
    db.favorito.findMany({ where: recente, select: { criadoEm: true } }),
    db.contato.findMany({ where: recente, select: { criadoEm: true, resultado: true } }),
    // Candidatos que cada recrutador colocou nas pastas (sem os tirados com carimbo).
    db.favoritoPasta.groupBy({ by: ["recrutadorId"], where: { empresaId: empresa.id, remocaoId: null }, _count: { _all: true } }),
  ]);
  const doDia = (l: { criadoEm: Date }[]) => l.filter((x) => x.criadoEm >= hoje).length;
  const resumo: [string, { criadoEm: Date }[]][] = [
    ["Buscas", buscas7],
    ["Candidatos salvos", salvos7],
    ["Tentativas de contato", contatos7],
    ["Entrevistas marcadas", contatos7.filter((c) => c.resultado === "entrevista")],
  ];
  const entrevistas = contatos.filter((c) => c.resultado === "entrevista");

  // Números do topo.
  const contatados = new Set(contatos.map((c) => c.githubLogin)).size;
  const entrevistados = new Set(entrevistas.map((c) => c.githubLogin)).size;
  const recusas = new Set(contatos.filter((c) => c.resultado === "recusou").map((c) => c.githubLogin)).size;

  // Série temporal.
  const passo = passoDoPeriodo(dias);
  const n = Math.ceil(dias / passo);
  const datas: Record<Serie, Date[]> = {
    buscas: buscas.map((b) => b.criadoEm),
    salvos: salvos.map((s) => s.criadoEm),
    contatos: contatos.map((c) => c.criadoEm),
    entrevistas: entrevistas.map((c) => c.criadoEm),
  };
  const linhas = series.map((s) => ({ s, valores: agrupar(datas[s], agora, passo, n) }));
  const rotuloIntervalo = (i: number) => {
    const fimI = new Date(agora.getTime() - (n - 1 - i) * passo * 86_400_000);
    const iniI = new Date(fimI.getTime() - (passo - 1) * 86_400_000);
    const f = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    return passo === 1 ? f(fimI) : `${f(iniI)} a ${f(fimI)}`;
  };

  // Resultado das abordagens: o último estado de cada contato registrado.
  const porResultado = (Object.keys(RESULTADOS) as Resultado[]).map((r) => [r, contatos.filter((c) => c.resultado === r).length] as const);

  // Cruzamento por recrutador.
  // Ordenado por quem mais busca.
  const porRecrutador = empresa.recrutadores
    .map((r) => {
      const cs = contatos.filter((c) => c.recrutadorId === r.id);
      return {
        nome: r.nome,
        buscas: buscas.filter((b) => b.recrutadorId === r.id).length,
        salvos: salvos.filter((s) => s.recrutadorId === r.id).length,
        contatos: cs.length,
        entrevistas: cs.filter((c) => c.resultado === "entrevista").length,
        pastas: nasPastas.find((p) => p.recrutadorId === r.id)?._count._all ?? 0,
      };
    })
    .sort((a, b) => b.buscas - a.buscas);
  const maxRec = Math.max(1, ...porRecrutador.flatMap((r) => [r.buscas, r.salvos, r.contatos, r.entrevistas]));

  // Candidatos contatados: tentativa mais recente de cada um.
  const ultimos = new Map<string, (typeof contatos)[number] & { tentativas: number }>();
  for (const c of contatos) {
    const u = ultimos.get(c.githubLogin);
    if (u) u.tentativas++;
    else ultimos.set(c.githubLogin, { ...c, tentativas: 1 });
  }

  const numeros: [string, number, string?][] = [
    ["Buscas", buscas.length],
    ["Candidatos salvos", salvos.length],
    ["Candidatos contatados", contatados, `${contatos.length} ${contatos.length === 1 ? "tentativa" : "tentativas"}`],
    ["Entrevistas", entrevistados],
    ["Recusas", recusas],
  ];
  const funil: [string, number][] = [
    ["Buscas", buscas.length],
    ["Salvos", salvos.length],
    ["Contatados", contatados],
    ["Entrevistas", entrevistados],
  ];
  const maxFunil = Math.max(1, ...funil.map(([, v]) => v));

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">Relatórios</h1>
      <p className="subtitulo mt-2">O trabalho dos recrutadores: buscas, candidatos salvos, contatos e entrevistas.</p>

      <form className="card mt-6 flex flex-wrap items-end gap-x-6 gap-y-4 p-5">
        <label>
          <span className="rotulo block">Período</span>
          <select name="p" defaultValue={periodo} className="field mt-1 !w-44">
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="365">Últimos 12 meses</option>
          </select>
        </label>
        <label>
          <span className="rotulo block">Recrutador</span>
          <select name="r" defaultValue={rec ? String(rec.id) : ""} className="field mt-1 !w-48">
            <option value="">Toda a empresa</option>
            {empresa.recrutadores.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="rotulo">Cruzar no gráfico</legend>
          <div key={series.join()} className="mt-1 flex flex-wrap gap-x-4">
            {(Object.keys(SERIES) as Serie[]).map((s) => (
              <label key={s} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                <NeonCheckbox name="s" value={s} defaultChecked={series.includes(s)} />
                {SERIES[s].rotulo}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn btn-primary">Aplicar</button>
      </form>

      <section className="card mt-6 overflow-x-auto p-5">
        <h2 className="font-semibold">Hoje e nesta semana</h2>
        <p className="text-xs text-muted">{rec ? `Só ${rec.nome}.` : "Toda a empresa."} A semana são os últimos 7 dias, contando hoje.</p>
        <table className="mt-3 w-full min-w-[24rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="p-2 font-medium">O quê</th>
              <th className="p-2 font-medium">Hoje</th>
              <th className="p-2 font-medium">Últimos 7 dias</th>
            </tr>
          </thead>
          <tbody>
            {resumo.map(([rotulo, l]) => (
              <tr key={rotulo} className="border-b border-border last:border-0">
                <th className="p-2 text-left font-normal">{rotulo}</th>
                <td className="num p-2 font-mono">{doDia(l)}</td>
                <td className="num p-2 font-mono">{l.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <h2 className="mt-10 text-xl font-bold">No período escolhido</h2>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {numeros.map(([rotulo, valor, extra]) => (
          <div key={rotulo} className="card p-4">
            <dt className="text-sm text-muted">{rotulo}</dt>
            <dd className="display num mt-1 text-3xl font-bold">{valor.toLocaleString("pt-BR")}</dd>
            {extra && <dd className="text-xs text-muted">{extra}</dd>}
          </div>
        ))}
      </dl>

      <section className="card mt-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Ao longo do tempo</h2>
            <p className="text-xs text-muted">Quantidade por {passo === 1 ? "dia" : passo === 7 ? "semana" : "mês"}. Marque as séries acima para cruzar.</p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {series.map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[s].cor }} aria-hidden />
                {SERIES[s].rotulo}
              </li>
            ))}
          </ul>
        </div>
        <GraficoLinhas linhas={linhas} rotulo={rotuloIntervalo} />
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">Ver em tabela</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[24rem]">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-2 font-medium">Período</th>
                  {series.map((s) => (
                    <th key={s} className="p-2 font-medium">{SERIES[s].rotulo}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: n }, (_, i) => n - 1 - i).map((i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="p-2 text-muted">{rotuloIntervalo(i)}</td>
                    {linhas.map((l) => (
                      <td key={l.s} className="num p-2 font-mono">{l.valores[i]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Funil</h2>
          <p className="text-xs text-muted">De cada etapa para a seguinte, no período.</p>
          <ul className="mt-4 space-y-3">
            {funil.map(([rotulo, valor], i) => {
              const conv = i > 0 ? conversao(valor, funil[i - 1][1]) : null;
              return (
                <li key={rotulo}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{rotulo}</span>
                    <span className="num font-mono">
                      {valor}
                      {i > 0 && <span className="ml-2 text-xs text-muted">{conv === null ? "—" : `${conv}% da etapa anterior`}</span>}
                    </span>
                  </div>
                  <span className="mt-1 block h-2.5 rounded-r-[4px] bg-primary" style={{ width: `${Math.max(1, (valor / maxFunil) * 100)}%` }} />
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Resultado das abordagens</h2>
          <p className="text-xs text-muted">Situação atual de cada tentativa de contato registrada no período.</p>
          {contatos.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Nenhuma tentativa de contato no período. Registre pelo perfil do candidato ou por um portfólio.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {porResultado.map(([r, v]) => (
                <li key={r}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{RESULTADOS[r]}</span>
                    <span className="num font-mono">
                      {v} <span className="text-xs text-muted">({conversao(v, contatos.length)}%)</span>
                    </span>
                  </div>
                  <span className="mt-1 block h-2.5 rounded-r-[4px] bg-primary" style={{ width: `${Math.max(1, (v / contatos.length) * 100)}%` }} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {!rec && (
        <section className="card mt-6 overflow-x-auto p-5">
          <h2 className="font-semibold">Por recrutador</h2>
          <p className="text-xs text-muted">Quem mais busca aparece primeiro. Cada número na mesma escala; candidatos nas pastas é o total de hoje.</p>
          <table className="mt-3 w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="p-2 font-medium">Recrutador</th>
                {(["buscas", "salvos", "contatos", "entrevistas"] as const).map((s) => (
                  <th key={s} className="p-2 font-medium">{SERIES[s].rotulo}</th>
                ))}
                <th className="p-2 font-medium">Candidatos nas pastas</th>
              </tr>
            </thead>
            <tbody>
              {porRecrutador.map((r) => (
                <tr key={r.nome} className="border-b border-border last:border-0">
                  <th className="p-2 text-left font-normal">{r.nome}</th>
                  {(["buscas", "salvos", "contatos", "entrevistas"] as const).map((s) => (
                    <td key={s} className="p-2">
                      <span className="flex items-center gap-2">
                        <span className="h-2 rounded-r-[4px]" style={{ width: `${(r[s] / maxRec) * 5}rem`, background: SERIES[s].cor }} />
                        <span className="num font-mono">{r[s]}</span>
                      </span>
                    </td>
                  ))}
                  <td className="num p-2 font-mono">{r.pastas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-xl font-bold">Entrevistas</h2>
        <p className="subtitulo mt-1">Candidatos com entrevista marcada no período e quem marcou.</p>
        {entrevistas.length === 0 ? (
          <p className="card mt-4 p-6 text-center text-sm text-muted">Nenhuma entrevista marcada no período.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3 font-medium">Candidato</th>
                  <th className="p-3 font-medium">Marcada por</th>
                  <th className="p-3 font-medium">Contato registrado por</th>
                  <th className="p-3 font-medium">Última mudança</th>
                </tr>
              </thead>
              <tbody>
                {entrevistas.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0">
                    <td className="p-3"><Candidato login={c.githubLogin} /></td>
                    <td className="p-3">{(c.alteradoPor ?? c.recrutador)?.nome ?? "Perfil removido"}</td>
                    <td className="p-3 text-muted">{c.recrutador?.nome ?? "Perfil removido"}</td>
                    <td className="p-3 text-muted">{c.atualizadoEm.toLocaleDateString("pt-BR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-bold">Candidatos contatados</h2>
        {ultimos.size === 0 ? (
          <p className="card mt-4 p-6 text-center text-sm text-muted">Ninguém foi contatado no período.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3 font-medium">Candidato</th>
                  <th className="p-3 font-medium">Resultado atual</th>
                  <th className="p-3 font-medium">Tentativas</th>
                  <th className="p-3 font-medium">Último contato</th>
                </tr>
              </thead>
              <tbody>
                {[...ultimos.values()].map((c) => (
                  <tr key={c.githubLogin} className="border-b border-border last:border-0">
                    <td className="p-3"><Candidato login={c.githubLogin} /></td>
                    <td className="p-3">{RESULTADOS[c.resultado as Resultado] ?? c.resultado}</td>
                    <td className="num p-3 font-mono">{c.tentativas}</td>
                    <td className="p-3 text-muted">
                      {c.recrutador?.nome ?? "Perfil removido"} · {c.criadoEm.toLocaleDateString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-6 flex gap-2 text-xs text-muted">
        <Info size={14} className="mt-0.5 shrink-0" />
        Como os números são contados: a mesma busca repetida em até 30 minutos conta uma vez; buscas feitas antes de 01/12/2026 não têm recrutador e
        só aparecem em “Toda a empresa”; um favorito removido sai da contagem de salvos, e mover um favorito de pasta passa ele para quem moveu.
      </p>
    </>
  );
}

/** O administrador não abre a análise (é dos recrutadores): o link vai para o perfil público no GitHub. */
function Candidato({ login }: { login: string }) {
  return (
    <a href={`https://github.com/${login}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
      @{login} <ExternalLink size={12} aria-label="(abre o GitHub)" />
    </a>
  );
}

/** Linhas no mesmo eixo (todas são contagens). Passar o mouse num ponto mostra o valor. */
function GraficoLinhas({ linhas, rotulo }: { linhas: { s: Serie; valores: number[] }[]; rotulo: (i: number) => string }) {
  const L = 640, A = 220, E = 32, B = 22, T = 12, D = 12;
  const n = linhas[0]?.valores.length ?? 0;
  const max = Math.max(1, ...linhas.flatMap((l) => l.valores));
  const topo = Math.max(1, Math.ceil(max / 4) * 4);
  const x = (i: number) => E + (n <= 1 ? 0 : (i / (n - 1)) * (L - E - D));
  const y = (v: number) => T + (1 - v / topo) * (A - T - B);
  const marcas = [0, topo / 2, topo];
  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="mt-4 h-auto w-full" role="img" aria-label="Gráfico de linhas das séries escolhidas">
      {marcas.map((m) => (
        <g key={m}>
          <line x1={E} x2={L - D} y1={y(m)} y2={y(m)} stroke="var(--border)" strokeWidth={1} />
          <text x={E - 6} y={y(m) + 4} textAnchor="end" className="fill-[var(--muted)] text-[10px]">
            {m}
          </text>
        </g>
      ))}
      <text x={E} y={A - 4} className="fill-[var(--muted)] text-[10px]">{rotulo(0)}</text>
      <text x={L - D} y={A - 4} textAnchor="end" className="fill-[var(--muted)] text-[10px]">{rotulo(n - 1)}</text>
      {linhas.map((l) => (
        <g key={l.s}>
          <polyline
            fill="none"
            stroke={SERIES[l.s].cor}
            strokeWidth={2}
            strokeLinejoin="round"
            points={l.valores.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          />
          {l.valores.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={n > 40 ? 2.5 : 4} fill={SERIES[l.s].cor} stroke="var(--surface)" strokeWidth={2}>
              <title>{`${SERIES[l.s].rotulo} · ${rotulo(i)}: ${v}`}</title>
            </circle>
          ))}
        </g>
      ))}
    </svg>
  );
}
