import Link from "next/link";
import { Suspense } from "react";
import { FolderOpen, Lock, RotateCw, Users } from "lucide-react";
import Avatar from "@/components/Avatar";
import Carregando from "@/components/Carregando";
import { db } from "@/lib/db";
import { filtrosParaParams, normalizar, rotulos } from "@/lib/filtros";
import { empresaAtual } from "@/lib/session";
import { CANAIS, pastasVisiveis, podeVerPasta, RESULTADOS, type Canal, type Resultado } from "@/lib/visibilidade";

export const metadata = { title: "Equipe — Oásis" };

const DIAS = 30;
const LIMITE = 30;
const AVATAR = { id: true, nome: true, fotoEm: true } as const;
const data = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

export default function Equipe({ searchParams }: PageProps<"/equipe">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Equipe</h1>
      <p className="subtitulo mt-2">O que os outros recrutadores da empresa estão buscando, salvando e contatando.</p>
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function Titulo({ t, d }: { t: string; d?: string }) {
  return (
    <>
      <h2 className="text-xl font-bold">{t}</h2>
      {d && <p className="subtitulo mt-1">{d}</p>}
    </>
  );
}

const Vazio = ({ texto }: { texto: string }) => <p className="card mt-4 p-5 text-sm text-muted">{texto}</p>;

async function Conteudo({ searchParams }: { searchParams: PageProps<"/equipe">["searchParams"] }) {
  const empresa = await empresaAtual();
  const eu = empresa.recrutador.id;
  const colegas = empresa.recrutadores.filter((r) => r.id !== eu);

  if (colegas.length === 0) {
    return (
      <div className="card mt-6 flex flex-col items-center gap-3 p-10 text-center">
        <Users size={28} className="text-primary" />
        <p className="text-muted">Por enquanto só existe o seu perfil. Crie outros em “Trocar perfil”, no topo.</p>
      </div>
    );
  }

  // ?r=id mostra um colega só; sem ele, todos os colegas (nunca você nem registros sem autor).
  const { r } = await searchParams;
  const filtro = colegas.find((c) => String(c.id) === r);
  const ids = filtro ? [filtro.id] : colegas.map((c) => c.id);
  const desde = new Date();
  desde.setDate(desde.getDate() - DIAS);
  const quem = { empresaId: empresa.id, recrutadorId: { in: ids } };

  const [nBuscas, nSalvos, nContatos, pastas, salvos, buscas, contatos] = await Promise.all([
    db.busca.groupBy({ by: ["recrutadorId"], where: { ...quem, criadoEm: { gte: desde } }, _count: { _all: true } }),
    db.favorito.groupBy({ by: ["recrutadorId"], where: quem, _count: { _all: true } }),
    db.contato.groupBy({ by: ["recrutadorId"], where: { ...quem, criadoEm: { gte: desde } }, _count: { _all: true } }),
    db.pasta.findMany({
      where: { AND: [pastasVisiveis(empresa.id, eu), { criadorId: { in: ids } }] },
      include: { criador: { select: AVATAR }, _count: { select: { favoritos: true, portfolios: true } } },
      orderBy: { nome: "asc" },
    }),
    db.favorito.findMany({
      where: quem,
      include: { pastas: { include: { pasta: { include: { membros: true } } } }, recrutador: { select: AVATAR } },
      orderBy: { criadoEm: "desc" },
      take: LIMITE,
    }),
    db.busca.findMany({ where: quem, include: { recrutador: { select: AVATAR } }, orderBy: { criadoEm: "desc" }, take: LIMITE }),
    db.contato.findMany({ where: quem, include: { recrutador: { select: AVATAR } }, orderBy: { criadoEm: "desc" }, take: LIMITE }),
  ]);
  const conta = (g: { recrutadorId: number | null; _count: { _all: number } }[], id: number) => g.find((x) => x.recrutadorId === id)?._count._all ?? 0;

  return (
    <>
      <section className="mt-8">
        <Titulo t="Colegas" d={`Números dos últimos ${DIAS} dias (salvos: favoritos que estão com o colega hoje). Clique num colega para ver só o que é dele.`} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/equipe" className={`chip ${filtro ? "chip-neutro" : ""}`} aria-current={filtro ? undefined : "page"}>
            Todos os colegas
          </Link>
          {filtro && (
            <span className="chip inline-flex items-center gap-1.5" aria-current="page">
              <Avatar r={filtro} tamanho={18} /> Só {filtro.nome}
            </span>
          )}
        </div>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colegas.map((c) => (
            <li key={c.id}>
              <Link
                href={filtro?.id === c.id ? "/equipe" : `/equipe?r=${c.id}`}
                aria-current={filtro?.id === c.id ? "page" : undefined}
                className={`card card-hover flex items-center gap-3 p-4 ${filtro?.id === c.id ? "!border-primary" : ""}`}
              >
                <Avatar r={c} tamanho={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.nome}</span>
                  <span className="num mt-1 flex flex-wrap gap-x-3 text-xs text-muted">
                    <span>{conta(nBuscas, c.id)} buscas</span>
                    <span>{conta(nSalvos, c.id)} salvos</span>
                    <span>{conta(nContatos, c.id)} contatos</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <Titulo t="Pastas dos colegas" d="Pastas criadas por eles que você pode ver: as de todos e as compartilhadas com você." />
        {pastas.length === 0 ? (
          <Vazio texto="Nenhuma pasta de colega visível para você." />
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pastas.map((p) => (
              <li key={p.id}>
                <Link href={`/favoritos?pasta=${p.id}`} className="card card-hover flex h-full flex-col gap-2 p-4">
                  <span className="flex items-center gap-2 font-semibold">
                    <FolderOpen size={16} className="shrink-0 text-primary" aria-hidden />
                    <span className="truncate">{p.nome}</span>
                    {!p.todos && <Lock size={12} className="shrink-0 text-muted" aria-label="Compartilhada só com alguns" />}
                  </span>
                  <span className="num text-xs text-muted">
                    {p._count.favoritos} {p._count.favoritos === 1 ? "candidato" : "candidatos"} · {p._count.portfolios}{" "}
                    {p._count.portfolios === 1 ? "portfólio" : "portfólios"}
                  </span>
                  {p.criador && (
                    <span className="mt-auto flex items-center gap-2 text-xs text-muted">
                      <Avatar r={p.criador} tamanho={20} /> Criada por {p.criador.nome}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <Titulo
          t="Quem salvou quem"
          d="Favoritos que cada colega salvou e as pastas onde estão hoje."
        />
        {salvos.length === 0 ? (
          <Vazio texto="Nenhum candidato salvo pelos colegas." />
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3 font-medium">Candidato</th>
                  <th className="p-3 font-medium">Salvo por</th>
                  <th className="p-3 font-medium">Pastas</th>
                  <th className="p-3 font-medium">Quando</th>
                </tr>
              </thead>
              <tbody>
                {salvos.map((f) => (
                  <tr key={f.githubLogin} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <Link href={`/candidato/${f.githubLogin}`} className="font-semibold text-primary hover:underline">
                        @{f.githubLogin}
                      </Link>
                    </td>
                    <td className="p-3">{f.recrutador && <Pessoa r={f.recrutador} />}</td>
                    <td className="p-3 text-muted">
                      {f.pastas.length === 0
                        ? "Sem pasta"
                        : f.pastas.map((l) => (podeVerPasta(l.pasta, eu) ? l.pasta.nome : "Pasta restrita")).filter((n, i, a) => a.indexOf(n) === i).join(", ")}
                    </td>
                    <td className="num p-3 text-muted">{data(f.criadoEm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-12">
        <Titulo t="Buscas dos colegas" d={`As últimas ${LIMITE}. Buscas feitas antes de 01/12/2026 não guardam quem buscou e não aparecem aqui.`} />
        {buscas.length === 0 ? (
          <Vazio texto="Nenhuma busca dos colegas ainda." />
        ) : (
          <ul className="card mt-4 divide-y divide-border overflow-hidden">
            {buscas.map((b) => {
              const bruto = (b.filtros ?? {}) as Record<string, unknown>;
              const f = normalizar({
                ...bruto,
                linguagens: bruto.linguagens ?? (b.linguagem ? [b.linguagem] : []),
                regioes: bruto.regioes ?? (b.localizacao ? [b.localizacao] : []),
              });
              const u = filtrosParaParams(f);
              u.set("buscar", "1");
              return (
                <li key={b.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap gap-2">
                      {rotulos(f).map((t) => (
                        <span key={String(t)} className="chip">
                          {t}
                        </span>
                      ))}
                    </p>
                    <p className="num mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      {b.recrutador && <Pessoa r={b.recrutador} />}
                      <span>
                        · {data(b.criadoEm)} · {b.total.toLocaleString("pt-BR")} perfis
                      </span>
                    </p>
                  </div>
                  <Link href={`/busca?${u}`} aria-label="Repetir busca" title="Repetir busca" className="btn btn-outline shrink-0">
                    <RotateCw size={14} /> <span className="hidden sm:inline">Repetir</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <Titulo t="Contatos dos colegas" d="Quem foi abordado, por quem e o resultado atual." />
        {contatos.length === 0 ? (
          <Vazio texto="Nenhum contato registrado pelos colegas." />
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="p-3 font-medium">Candidato</th>
                  <th className="p-3 font-medium">Por</th>
                  <th className="p-3 font-medium">Canal</th>
                  <th className="p-3 font-medium">Resultado</th>
                  <th className="p-3 font-medium">Quando</th>
                </tr>
              </thead>
              <tbody>
                {contatos.map((c) => (
                  <tr key={c.id} className="border-b border-border align-top last:border-0">
                    <td className="p-3">
                      <Link href={`/candidato/${c.githubLogin}`} className="font-semibold text-primary hover:underline">
                        @{c.githubLogin}
                      </Link>
                      {c.observacao && <p className="mt-1 line-clamp-2 max-w-xs text-xs text-muted">{c.observacao}</p>}
                    </td>
                    <td className="p-3">{c.recrutador && <Pessoa r={c.recrutador} />}</td>
                    <td className="p-3 text-muted">{CANAIS[c.canal as Canal] ?? c.canal}</td>
                    <td className="p-3">{RESULTADOS[c.resultado as Resultado] ?? c.resultado}</td>
                    <td className="num p-3 text-muted">{data(c.criadoEm)}</td>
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

function Pessoa({ r }: { r: { id: number; nome: string; fotoEm: Date | null } }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Avatar r={r} tamanho={20} />
      <span className="font-medium text-foreground">{r.nome}</span>
    </span>
  );
}
