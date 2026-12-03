"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { LOGIN_VALIDO } from "@/lib/github";
import { empresaAtual } from "@/lib/session";
import { MOTIVOS_REMOCAO, mudancasPastas, pastasVisiveis, podeVerPasta, type MotivoRemocao } from "@/lib/visibilidade";
import type { Estado } from "./auth";

export type PortfolioDoCandidato = { id: number; nome: string; pasta: string };
/** O que o navegador precisa perguntar antes de remover: portfólios que eu vejo e pastas restritas de colegas. */
export type PerguntaRemocao = { portfolios: PortfolioDoCandidato[]; restritos: number; pastasRestritas: number };
export type RespostaFavorito = { erro?: string; pergunta?: PerguntaRemocao };

export type PastaEscolha = { id: number; nome: string; restrita: boolean; marcada: boolean };
export type EstadoFavorito = { erro?: string; salvo: boolean; pastas: PastaEscolha[]; restritas: number };

type Empresa = Awaited<ReturnType<typeof empresaAtual>>;

/** As linhas FavoritoPasta do candidato, separadas entre pastas que este recrutador vê e as que não vê. */
async function pastasDoCandidato(empresa: Empresa, login: string) {
  const linhas = await db.favoritoPasta.findMany({
    where: { empresaId: empresa.id, githubLogin: login },
    include: { pasta: { include: { membros: true } } },
  });
  const eu = empresa.recrutador.id;
  return { vistas: linhas.filter((l) => podeVerPasta(l.pasta, eu)), ocultas: linhas.filter((l) => !podeVerPasta(l.pasta, eu)) };
}

/** Pastas que o recrutador pode escolher para o candidato, com as que ele já ocupa marcadas. */
export async function pastasDoFavorito(login: string): Promise<EstadoFavorito> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return { erro: "Usuário inválido.", salvo: false, pastas: [], restritas: 0 };
  const [fav, pastas, { vistas, ocultas }] = await Promise.all([
    db.favorito.findUnique({ where: { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } } }),
    db.pasta.findMany({ where: pastasVisiveis(empresa.id, empresa.recrutador.id), orderBy: { criadoEm: "asc" } }),
    pastasDoCandidato(empresa, login),
  ]);
  const marcadas = new Set(vistas.map((l) => l.pastaId));
  return {
    salvo: Boolean(fav),
    pastas: pastas.map((p) => ({ id: p.id, nome: p.nome, restrita: !p.todos, marcada: marcadas.has(p.id) })),
    restritas: ocultas.length,
  };
}

/**
 * Salva o candidato nas pastas marcadas (cria o favorito se ainda não existe). Só mexe nas pastas que o
 * recrutador vê; desmarcar todas deixa o candidato só em "Todos os favoritos". Limite -1 = ilimitado.
 */
export async function salvarPastas(login: string, ids: number[]): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return "Usuário inválido.";
  const eu = empresa.recrutador.id;
  const chave = { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } };
  const visiveis = await db.pasta.findMany({ where: pastasVisiveis(empresa.id, eu) });

  if (!(await db.favorito.findUnique({ where: chave }))) {
    const limite = empresa.plano.limiteFavoritos;
    if (limite >= 0 && (await db.favorito.count({ where: { empresaId: empresa.id } })) >= limite) {
      return `Limite de ${limite} favoritos do seu plano atingido.`;
    }
    await db.favorito.create({ data: { empresaId: empresa.id, githubLogin: login, recrutadorId: eu } });
  }

  const atuais = await db.favoritoPasta.findMany({ where: { empresaId: empresa.id, githubLogin: login }, select: { pastaId: true } });
  const m = mudancasPastas(
    atuais.map((a) => a.pastaId),
    ids.filter((i) => Number.isInteger(i)),
    visiveis.map((p) => p.id),
  );
  const novas = visiveis.filter((p) => m.adicionar.includes(p.id));
  await db.$transaction([
    db.favoritoPasta.createMany({ data: m.adicionar.map((pastaId) => ({ empresaId: empresa.id, githubLogin: login, pastaId, recrutadorId: eu })) }),
    db.favoritoPasta.deleteMany({ where: { empresaId: empresa.id, githubLogin: login, pastaId: { in: m.remover } } }),
    // Avisa os colegas (sino). Só em pasta de todos, para não revelar o nome de uma pasta restrita.
    db.notificacao.createMany({
      data: novas
        .filter((p) => p.todos)
        .map((p) => ({
          empresaId: empresa.id,
          autorId: eu,
          texto: `${empresa.recrutador.nome} adicionou @${login} à pasta “${p.nome}”.`,
          link: `/favoritos?pasta=${p.id}`,
        })),
    }),
  ]);
  refresh();
}

/**
 * Tira o candidato dos favoritos deste recrutador: sai das pastas que ele vê. Se o candidato continua em
 * pastas restritas de colegas, o favorito fica e o motivo vira carimbo nessas pastas ("organizando" não carimba).
 * Sem `modo` (portfólios que ele vê) ou sem `motivo` (pastas restritas), não remove: devolve o que perguntar.
 */
export async function removerFavorito(
  login: string,
  opcoes: { modo?: "so_favoritos" | "tudo"; motivo?: MotivoRemocao | "organizando"; texto?: string } = {},
): Promise<RespostaFavorito> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return { erro: "Usuário inválido." };
  const chave = { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } };
  if (!(await db.favorito.findUnique({ where: chave }))) return { erro: "Este candidato não está nos favoritos." };

  const [em, { vistas, ocultas }] = await Promise.all([
    db.portfolioCandidato.findMany({
      where: { githubLogin: login, portfolio: { pasta: { empresaId: empresa.id } } },
      include: { portfolio: { include: { pasta: { include: { membros: true } } } } },
    }),
    pastasDoCandidato(empresa, login),
  ]);
  const portfolios = em.filter((c) => podeVerPasta(c.portfolio.pasta, empresa.recrutador.id));
  if ((portfolios.length && !opcoes.modo) || (ocultas.length && !opcoes.motivo)) {
    return {
      pergunta: {
        portfolios: portfolios.map((c) => ({ id: c.portfolioId, nome: c.portfolio.nome, pasta: c.portfolio.pasta.nome })),
        restritos: em.length - portfolios.length,
        pastasRestritas: ocultas.length,
      },
    };
  }

  const texto = opcoes.texto?.trim().slice(0, 500) || null;
  const motivo = opcoes.motivo;
  if (ocultas.length && motivo !== "organizando") {
    if (!motivo || !(motivo in MOTIVOS_REMOCAO)) return { erro: "Escolha o motivo." };
    if (motivo === "outro" && !texto) return { erro: "Escreva o motivo." };
  }

  await db.$transaction(async (tx) => {
    if (opcoes.modo === "tudo") {
      await tx.portfolioCandidato.deleteMany({ where: { githubLogin: login, portfolioId: { in: portfolios.map((c) => c.portfolioId) } } });
    }
    if (!ocultas.length) {
      await tx.favorito.delete({ where: chave }); // as linhas de pasta saem junto (cascade)
      return;
    }
    await tx.favoritoPasta.deleteMany({ where: { empresaId: empresa.id, githubLogin: login, pastaId: { in: vistas.map((l) => l.pastaId) } } });
    if (motivo && motivo !== "organizando") {
      const r = await tx.remocaoFavorito.create({
        data: { empresaId: empresa.id, githubLogin: login, recrutadorId: empresa.recrutador.id, motivo, texto },
      });
      await tx.favoritoPasta.updateMany({
        where: { empresaId: empresa.id, githubLogin: login, pastaId: { in: ocultas.map((l) => l.pastaId) } },
        data: { remocaoId: r.id },
      });
    }
  });
  refresh();
  return {};
}

/** O dono da pasta decide sobre o carimbo: manter o candidato (some o carimbo) ou tirá-lo desta pasta. */
export async function decidirCarimbo(pastaId: number, login: string, manter: boolean): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login) || !Number.isInteger(pastaId)) return "Pedido inválido.";
  if (!(await db.pasta.findFirst({ where: { id: pastaId, ...pastasVisiveis(empresa.id, empresa.recrutador.id) }, select: { id: true } }))) {
    return "Pasta não encontrada.";
  }
  const chave = { pastaId_empresaId_githubLogin: { pastaId, empresaId: empresa.id, githubLogin: login } };
  if (!(await db.favoritoPasta.findUnique({ where: chave }))) return "O candidato não está mais nesta pasta.";
  if (manter) {
    await db.favoritoPasta.update({ where: chave, data: { remocaoId: null } });
  } else {
    await db.$transaction(async (tx) => {
      await tx.favoritoPasta.delete({ where: chave });
      // Era a última pasta: todos já tiraram o candidato, então ele sai dos favoritos.
      if (!(await tx.favoritoPasta.count({ where: { empresaId: empresa.id, githubLogin: login } }))) {
        await tx.favorito.delete({ where: { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } } });
      }
    });
  }
  refresh();
}

export async function salvarAvaliacao(login: string, _: Estado, f: FormData): Promise<Estado> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return { erro: "Usuário inválido." };

  const texto = String(f.get("texto") ?? "").trim();
  const notaBruta = String(f.get("nota") ?? "");
  const nota = notaBruta ? Number(notaBruta) : null;
  const privada = f.get("privada") === "1";
  const valores = { texto, nota: notaBruta, privada: privada ? "1" : "" };

  if (!texto) return { erro: "Escreva a observação.", valores };
  if (texto.length > 2000) return { erro: "A observação pode ter até 2000 caracteres.", valores };
  if (nota !== null && !(Number.isInteger(nota) && nota >= 1 && nota <= 5)) {
    return { erro: "A nota deve ser de 1 a 5.", valores };
  }

  await db.avaliacao.create({ data: { empresaId: empresa.id, recrutadorId: empresa.recrutador.id, githubLogin: login, nota, texto, privada } });
  refresh();
}

export async function excluirAvaliacao(id: number) {
  const empresa = await empresaAtual();
  // Só o autor exclui (ou qualquer um, se o perfil do autor foi removido); o empresaId barra outras empresas.
  await db.avaliacao.deleteMany({
    where: { id, empresaId: empresa.id, OR: [{ recrutadorId: empresa.recrutador.id }, { recrutadorId: null }] },
  });
  refresh();
}
