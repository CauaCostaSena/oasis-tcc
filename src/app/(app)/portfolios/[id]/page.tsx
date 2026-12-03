import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, AtSign, Briefcase, Building2, ExternalLink, Globe, Link2, Mail, MapPin, MessageSquare, Phone, ThumbsDown, ThumbsUp } from "lucide-react";
import { AlteradoPor } from "@/components/Avatar";
import Carregando from "@/components/Carregando";
import { FrostedFolderLookbook, type FolderSheet } from "@/components/ui/frosted-folder-lookbook";
import {
  AcoesPortfolio, AdicionarCandidato, BotaoExcluirContato, BotaoExcluirNota, FormContato, FormContatosCandidato, FormNota,
  RemoverCandidato, SeletorResultado,
} from "@/components/Portfolio";
import { db } from "@/lib/db";
import { obterContatosPublicos, obterPerfil, obterRepos, type ContatoPublico, type Perfil } from "@/lib/github";
import { empresaAtual } from "@/lib/session";
import { CANAIS, pastasVisiveis, podeAdministrar, RESULTADOS, type Canal, type Resultado } from "@/lib/visibilidade";

export const metadata = { title: "Portfólio — Oásis" };

export default function PaginaPortfolio({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <Suspense fallback={<Carregando />}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

// O campo "blog" do GitHub é texto livre: só vira link se for http(s).
const linkSeguro = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
const quando = (d: Date) => d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id: idBruto } = await params;
  const id = Number(idBruto);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const empresa = await empresaAtual();
  const eu = empresa.recrutador.id;

  const portfolio = await db.portfolio.findFirst({
    where: { id, pasta: pastasVisiveis(empresa.id, eu) },
    include: {
      pasta: true,
      criador: true,
      candidatos: { orderBy: { criadoEm: "asc" } },
      notas: { include: { recrutador: true }, orderBy: { criadoEm: "desc" } },
    },
  });
  if (!portfolio) notFound();

  const logins = portfolio.candidatos.map((c) => c.githubLogin);
  const [favs, manuais, contatos] = await Promise.all([
    db.favorito.findMany({ where: { empresaId: empresa.id }, select: { githubLogin: true } }),
    db.contatoCandidato.findMany({ where: { empresaId: empresa.id, githubLogin: { in: logins } } }),
    db.contato.findMany({
      where: { empresaId: empresa.id, githubLogin: { in: logins } },
      include: { recrutador: true, alteradoPor: true },
      orderBy: { criadoEm: "desc" },
    }),
  ]);

  // Dados do GitHub: um candidato que falhar não derruba a página.
  const fichas = await Promise.all(
    logins.map(async (login) => {
      const [perfil, publicos] = await Promise.all([
        obterPerfil(login).catch(() => null),
        obterContatosPublicos(login).catch((): ContatoPublico[] => []),
      ]);
      return { login, perfil, publicos, manual: manuais.find((m) => m.githubLogin === login) };
    }),
  );
  const fora = favs.map((f) => f.githubLogin).filter((l) => !logins.includes(l));
  const notasPor = (tipo: string) => portfolio.notas.filter((n) => n.tipo === tipo);

  // Fichas da pasta de plástico: as 4 primeiras; com mais candidatos, a quarta resume o resto.
  const mostradas = fichas.length > 4 ? fichas.slice(0, 3) : fichas;
  const linguagens = await Promise.all(
    mostradas.map(async (f) => {
      const repos = await obterRepos(f.login).catch(() => []);
      const conta = new Map<string, number>();
      for (const r of repos) if (!r.fork && r.linguagem) conta.set(r.linguagem, (conta.get(r.linguagem) ?? 0) + 1);
      return [...conta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Não identificada";
    }),
  );
  const folhas: FolderSheet[] = mostradas.map((f, i) => {
    const ultimo = contatos.find((c) => c.githubLogin === f.login);
    return {
      code: `Candidato ${String(i + 1).padStart(2, "0")}`,
      title: f.perfil?.nome ?? f.login,
      detail: `@${f.login}`,
      linhas: [
        ["Linguagem", linguagens[i]],
        ["Cidade", f.perfil?.localizacao ?? "Não informada"],
      ],
      selo: ultimo ? (RESULTADOS[ultimo.resultado as Resultado] ?? ultimo.resultado) : "Sem contato ainda",
      href: `/candidato/${f.login}`,
    };
  });
  if (fichas.length > 4) {
    folhas.push({ code: "E mais", title: `+${fichas.length - 3} candidatos`, detail: "Veja a lista completa abaixo", linhas: [] });
  }

  return (
    <>
      <Link href={`/favoritos?pasta=${portfolio.pastaId}`} className="btn btn-ghost !px-3">
        <ArrowLeft size={16} /> Pasta {portfolio.pasta.nome}
      </Link>

      <FrostedFolderLookbook
        className="mt-4"
        title={portfolio.nome}
        subtitle={`${logins.length} ${logins.length === 1 ? "candidato" : "candidatos"}`}
        line={`Pasta ${portfolio.pasta.nome}`}
        footer={portfolio.criador ? `Por ${portfolio.criador.nome}` : undefined}
        sheets={folhas}
        tint={portfolio.cor}
        abrirApos={450}
        height="clamp(30rem, 70vh, 40rem)"
      />

      <header className="mt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-bold sm:text-4xl">{portfolio.nome}</h1>
            <p className="subtitulo mt-2">
              {logins.length} {logins.length === 1 ? "candidato" : "candidatos"} · criado por {portfolio.criador?.nome ?? "perfil removido"} em{" "}
              {portfolio.criadoEm.toLocaleDateString("pt-BR")}
            </p>
          </div>
          <AcoesPortfolio
            id={portfolio.id}
            nome={portfolio.nome}
            cor={portfolio.cor}
            pastaId={portfolio.pastaId}
            podeExcluir={portfolio.criadorId === eu || podeAdministrar(portfolio.pasta, eu)}
          />
        </div>
      </header>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-bold">Candidatos</h2>
          <AdicionarCandidato id={portfolio.id} opcoes={fora} />
        </div>
        {fichas.length === 0 ? (
          <p className="card mt-4 p-8 text-center text-muted">Nenhum candidato neste portfólio. Adicione um favorito acima.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {fichas.map((f) => (
              <li key={f.login} className="card flex flex-col p-5">
                <Ficha perfil={f.perfil} login={f.login} publicos={f.publicos} />
                <div className="mt-4 border-t border-border pt-4">
                  <p className="rotulo">Contatos que você conseguiu fora do GitHub</p>
                  <FormContatosCandidato
                    login={f.login}
                    atual={{ telefone: f.manual?.telefone ?? "", linkedin: f.manual?.linkedin ?? "", outro: f.manual?.outro ?? "" }}
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                  <Link href={`/candidato/${f.login}`} className="btn btn-outline">
                    Perfil completo
                  </Link>
                  <RemoverCandidato id={portfolio.id} login={f.login} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold">Anotações</h2>
        <p className="subtitulo mt-1">Visíveis para todos que veem a pasta {portfolio.pasta.nome}.</p>
        <div className="card mt-4 p-5">
          <FormNota id={portfolio.id} candidatos={logins} />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {([
            ["nota", "Anotações", MessageSquare],
            ["positivo", "Pontos positivos", ThumbsUp],
            ["negativo", "Pontos negativos", ThumbsDown],
          ] as const).map(([tipo, titulo, Icone]) => (
            <div key={tipo} className="card p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Icone size={16} className={tipo === "negativo" ? "text-danger" : "text-primary"} /> {titulo}
                <span className="ml-auto font-mono text-xs text-muted">{notasPor(tipo).length}</span>
              </h3>
              {notasPor(tipo).length === 0 ? (
                <p className="mt-3 text-sm text-muted">Nada ainda.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {notasPor(tipo).map((n) => (
                    <li key={n.id} className="rounded-[var(--r-controle)] bg-surface-2 p-3 text-sm">
                      <div className="flex items-start justify-between gap-2 text-xs text-muted">
                        <span>
                          {n.githubLogin ? `@${n.githubLogin}` : "Geral"} · {n.recrutador?.nome ?? "Perfil removido"} · {quando(n.criadoEm)}
                        </span>
                        {(n.recrutadorId === eu || n.recrutadorId === null) && <BotaoExcluirNota id={n.id} />}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap break-words">{n.texto}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold">Tentativas de contato</h2>
        <p className="subtitulo mt-1">Entram nos relatórios. Atualize o resultado quando a conversa andar.</p>
        <div className="card mt-4 p-5">
          <FormContato portfolioId={portfolio.id} candidatos={logins} />
        </div>
        {contatos.length > 0 && (
          <ul className="card an-linhas mt-4">
            {contatos.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm">
                <Link href={`/candidato/${c.githubLogin}`} className="font-semibold text-primary hover:underline">
                  @{c.githubLogin}
                </Link>
                <span className="chip chip-neutro">{CANAIS[c.canal as Canal] ?? c.canal}</span>
                <span className="text-muted">
                  {c.recrutador?.nome ?? "Perfil removido"} · {quando(c.criadoEm)}
                </span>
                {c.observacao && <span className="basis-full whitespace-pre-wrap break-words text-muted">{c.observacao}</span>}
                <AlteradoPor c={c} />
                <span className="ml-auto flex items-center gap-1">
                  <SeletorResultado id={c.id} atual={c.resultado as Resultado} />
                  {(c.recrutadorId === eu || c.recrutadorId === null) && <BotaoExcluirContato id={c.id} />}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">Resultados possíveis: {Object.values(RESULTADOS).join(", ")}.</p>
      </section>
    </>
  );
}

/** Resumo do candidato + contatos públicos (GitHub, redes cadastradas e links do README do perfil). */
function Ficha({ perfil, login, publicos }: { perfil: Perfil | null; login: string; publicos: ContatoPublico[] }) {
  if (!perfil) {
    return <p className="text-sm text-muted">Não foi possível carregar @{login} do GitHub agora.</p>;
  }
  const contatos: { Icone: typeof Mail; texto: string; url?: string }[] = [
    ...(perfil.email ? [{ Icone: Mail, texto: perfil.email, url: `mailto:${perfil.email}` }] : []),
    ...(perfil.site ? [{ Icone: Globe, texto: perfil.site.replace(/^https?:\/\//i, ""), url: linkSeguro(perfil.site) }] : []),
    ...(perfil.twitter ? [{ Icone: AtSign, texto: `X: ${perfil.twitter}`, url: `https://x.com/${perfil.twitter}` }] : []),
    ...publicos.map((p) => ({ Icone: p.tipo === "E-mail" ? Mail : p.tipo === "WhatsApp" ? Phone : Link2, texto: `${p.tipo}: ${p.valor}`, url: p.url })),
  ];
  return (
    <>
      <div className="flex items-center gap-3">
        <Image src={perfil.avatar} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full border border-border" />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold">{perfil.nome ?? perfil.login}</h3>
          <p className="truncate text-sm text-muted">@{perfil.login}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-3 text-sm text-muted">{perfil.bio ?? "Sem biografia informada."}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {perfil.empresa && <li className="chip"><Building2 /> Trabalha em {perfil.empresa}</li>}
        {perfil.disponivel && <li className="chip"><Briefcase /> Disponível para contratação</li>}
        {perfil.localizacao && <li className="chip chip-neutro"><MapPin /> {perfil.localizacao}</li>}
      </ul>
      <p className="rotulo mt-4">Contatos públicos</p>
      {contatos.length === 0 ? (
        <p className="mt-1 text-sm text-muted">Nenhum contato público no GitHub. Preencha abaixo o que conseguir.</p>
      ) : (
        <ul className="mt-1 space-y-1 text-sm">
          {contatos.map((c) => (
            <li key={c.texto}>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-2 break-all hover:text-primary hover:underline">
                <c.Icone size={14} className="shrink-0 text-muted" /> {c.texto} <ExternalLink size={12} className="shrink-0 text-muted" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
