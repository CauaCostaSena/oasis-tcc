import Link from "next/link";
import { Suspense } from "react";
import { GitCompareArrows } from "lucide-react";
import CardCandidato from "@/components/CardCandidato";
import Carregando from "@/components/Carregando";
import { NeonCheckbox } from "@/components/Controles";
import { LimiteSelecao } from "@/components/LimiteSelecao";
import Carimbo, { type DadosCarimbo } from "@/components/Carimbo";
import { NovaPasta, Pasta, PastaVisual } from "@/components/Pastas";
import { CapaPortfolio, NovoPortfolio } from "@/components/Portfolio";
import { db } from "@/lib/db";
import { obterPerfil, type Perfil } from "@/lib/github";
import { empresaAtual } from "@/lib/session";
import { MOTIVOS_REMOCAO, pastasVisiveis, podeAdministrar, type MotivoRemocao } from "@/lib/visibilidade";

export const metadata = { title: "Favoritos — Oásis" };

export default function Favoritos({ searchParams }: PageProps<"/favoritos">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <Suspense fallback={<Carregando cards={4} />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const empresa = await empresaAtual();
  const eu = empresa.recrutador.id;
  const [favs, pastas] = await Promise.all([
    db.favorito.findMany({
      where: { empresaId: empresa.id },
      orderBy: { criadoEm: "desc" },
      include: { pastas: { include: { remocao: { include: { recrutador: { select: { id: true, nome: true, fotoEm: true } } } } } } },
    }),
    db.pasta.findMany({
      where: pastasVisiveis(empresa.id, eu),
      orderBy: { criadoEm: "asc" },
      include: { membros: true, portfolios: { include: { _count: { select: { candidatos: true } } }, orderBy: { criadoEm: "asc" } } },
    }),
  ]);
  const outros = empresa.recrutadores.filter((r) => r.id !== eu).map(({ id, nome }) => ({ id, nome }));
  const acesso = (p: (typeof pastas)[number]) =>
    p.todos ? "" : p.membros.length ? `Você + ${p.membros.length}` : p.criadorId === eu ? "Só você" : "Restrita";

  // ?pasta=<id> abre uma pasta; id desconhecido (ex.: pasta excluída ou sem acesso) volta para "Todos".
  const aberta = pastas.find((p) => String(p.id) === sp.pasta);
  const vejo = new Map(pastas.map((p) => [p.id, p.nome]));
  const naPasta = (f: (typeof favs)[number], id: number) => f.pastas.some((l) => l.pastaId === id);
  const visiveis = aberta ? favs.filter((f) => naPasta(f, aberta.id)) : favs;
  const perfis = (await Promise.all(visiveis.map((f) => obterPerfil(f.githubLogin)))).filter(
    (p): p is Perfil => p !== null,
  );
  const favDe = new Map(favs.map((f) => [f.githubLogin, f]));

  // Carimbo: na pasta aberta, o dela; em "Todos", o primeiro carimbo de uma pasta que eu vejo.
  const carimbo = (login: string): DadosCarimbo | null => {
    const l = favDe.get(login)?.pastas.find((x) => x.remocao && vejo.has(x.pastaId) && (!aberta || x.pastaId === aberta.id));
    if (!l?.remocao) return null;
    const m = MOTIVOS_REMOCAO[l.remocao.motivo as MotivoRemocao] ?? MOTIVOS_REMOCAO.outro;
    return {
      pastaId: l.pastaId,
      pasta: vejo.get(l.pastaId) ?? "",
      login,
      carimbo: m.carimbo,
      rotulo: m.rotulo,
      texto: l.remocao.texto,
      quem: l.remocao.recrutador,
      quando: l.remocao.criadoEm.toLocaleDateString("pt-BR"),
    };
  };

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">Favoritos</h1>
      <p className="subtitulo mt-2">Visível só para a sua empresa. Pastas podem ser só suas ou compartilhadas com quem você escolher.</p>

      <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        <div className="entra">
          <PastaVisual nome="Todos os favoritos" total={favs.length} cor={0} aberta={!aberta} papeis={favs.map((f) => f.githubLogin)}>
            <Link href="/favoritos" scroll={false} className="absolute inset-0 z-10 rounded-3xl" aria-label="Ver todos os favoritos" />
          </PastaVisual>
        </div>
        {pastas.map((p, i) => {
          const dentro = favs.filter((f) => naPasta(f, p.id));
          return (
            <div key={p.id} className="entra" style={{ "--n": i + 1 } as React.CSSProperties}>
              <Pasta
                aberta={aberta?.id === p.id}
                recrutadores={outros}
                p={{
                  id: p.id,
                  nome: p.nome,
                  total: dentro.length,
                  papeis: dentro.map((f) => f.githubLogin),
                  todos: p.todos,
                  membros: p.membros.map((m) => m.recrutadorId),
                  admin: podeAdministrar(p, eu),
                  acesso: acesso(p),
                }}
              />
            </div>
          );
        })}
        <div className="entra" style={{ "--n": pastas.length + 1 } as React.CSSProperties}>
          <NovaPasta recrutadores={outros} />
        </div>
      </div>

      {aberta && (
        <section className="mt-14">
          <h2 className="text-xl font-bold">Portfólios da pasta {aberta.nome}</h2>
          <p className="subtitulo mt-1">Reúna candidatos com suas anotações, contatos e pontos positivos e negativos.</p>
          <div className="mt-5 grid grid-cols-2 gap-6 pr-3 sm:grid-cols-3 lg:grid-cols-5">
            {aberta.portfolios.map((pf) => (
              <CapaPortfolio key={pf.id} id={pf.id} nome={pf.nome} cor={pf.cor} total={pf._count.candidatos} pasta={aberta.nome} />
            ))}
            <NovoPortfolio pastaId={aberta.id} candidatos={perfis.map((p) => ({ login: p.login, nome: p.nome }))} />
          </div>
        </section>
      )}

      <h2 className="mt-14 text-xl font-bold">{aberta ? `Favoritos em ${aberta.nome}` : "Todos os favoritos"}</h2>
      {perfis.length === 0 ? (
        <div className="card mt-4 flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-muted">
            {aberta
              ? "Esta pasta está vazia. Para colocar um favorito aqui, clique no marcador do card e marque esta pasta."
              : "Nenhum favorito ainda. Salve candidatos na busca para organizá-los aqui."}
          </p>
          <Link href={aberta ? "/favoritos" : "/painel"} className="btn btn-outline">
            {aberta ? "Ver todos os favoritos" : "Buscar candidatos"}
          </Link>
        </div>
      ) : (
        <>
          <p className="subtitulo mt-1">
            Marque até {empresa.plano.limiteComparar} candidatos (limite do plano {empresa.plano.nome}) para compará-los lado a lado.
          </p>
          {/* Formulário vazio: os checkboxes e o botão o referenciam por `form`, pois os cards já têm formulários. */}
          <form id="comparar" action="/comparar" />
          <LimiteSelecao limite={empresa.plano.limiteComparar} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {perfis.map((p) => {
              const c = carimbo(p.login);
              const nomes = (favDe.get(p.login)?.pastas ?? []).flatMap((l) => (vejo.has(l.pastaId) ? [vejo.get(l.pastaId)!] : []));
              return (
              <div key={p.login} className="flex flex-col">
                <div className="relative flex-1">
                  <CardCandidato p={p} favorito />
                  {c && <Carimbo c={c} />}
                </div>
                <div className="an-fav-rodape">
                  <span className="flex min-w-0 flex-1 flex-wrap gap-1" aria-label="Pastas">
                    {nomes.length ? (
                      nomes.map((n) => (
                        <span key={n} className="chip chip-neutro max-w-full truncate !text-[11px]">
                          {n}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted">Sem pasta</span>
                    )}
                  </span>
                  <label className="flex min-h-10 shrink-0 cursor-pointer items-center gap-2 text-sm">
                    <NeonCheckbox form="comparar" name="c" value={p.login} />
                    Comparar
                  </label>
                </div>
              </div>
              );
            })}
          </LimiteSelecao>
          <div className="flutuante an-acao mt-6">
            <p className="text-sm text-muted">Selecione os candidatos acima e abra a comparação.</p>
            <button form="comparar" className="btn btn-primary">
              <GitCompareArrows size={16} /> Comparar selecionados
            </button>
          </div>
        </>
      )}
    </>
  );
}
