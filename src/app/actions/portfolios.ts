"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { LOGIN_VALIDO } from "@/lib/github";
import { empresaAtual } from "@/lib/session";
import { CANAIS, CORES_PORTFOLIO, pastasVisiveis, podeAdministrar, RESULTADOS } from "@/lib/visibilidade";

const MAX_POR_PASTA = 20;
const MAX_TEXTO = 2000;
const TIPOS = ["nota", "positivo", "negativo"];
const nomeLimpo = (n: string) => n.trim().replace(/\s+/g, " ").slice(0, 40);

/** Portfólio de uma pasta que este recrutador vê; null se não existir para ele. */
async function portfolioVisivel(id: number) {
  const empresa = await empresaAtual();
  const portfolio = await db.portfolio.findFirst({
    where: { id, pasta: pastasVisiveis(empresa.id, empresa.recrutador.id) },
    include: { pasta: true },
  });
  return { empresa, portfolio };
}

/** Logins da lista que são favoritos da empresa (portfólio só aceita favoritos). */
async function soFavoritos(empresaId: number, logins: string[]) {
  const validos = [...new Set(logins)].filter((l) => LOGIN_VALIDO.test(l));
  const favs = await db.favorito.findMany({ where: { empresaId, githubLogin: { in: validos } }, select: { githubLogin: true } });
  return favs.map((f) => f.githubLogin);
}

export async function criarPortfolio(
  pastaId: number,
  nomeBruto: string,
  cor: string,
  logins: string[],
): Promise<{ erro: string } | { id: number }> {
  const empresa = await empresaAtual();
  const nome = nomeLimpo(nomeBruto);
  if (!nome) return { erro: "Dê um nome ao portfólio." };
  if (!CORES_PORTFOLIO.includes(cor)) return { erro: "Escolha uma das cores." };
  const pasta = await db.pasta.findFirst({ where: { id: pastaId, ...pastasVisiveis(empresa.id, empresa.recrutador.id) } });
  if (!pasta) return { erro: "Pasta não encontrada." };
  if ((await db.portfolio.count({ where: { pastaId } })) >= MAX_POR_PASTA) return { erro: `Limite de ${MAX_POR_PASTA} portfólios por pasta.` };
  const favs = await soFavoritos(empresa.id, logins);
  if (favs.length === 0) return { erro: "Escolha pelo menos 1 candidato dos favoritos." };
  const p = await db.portfolio.create({
    data: {
      pastaId,
      nome,
      cor,
      criadorId: empresa.recrutador.id,
      candidatos: { create: favs.map((githubLogin) => ({ githubLogin })) },
    },
  });
  refresh();
  return { id: p.id };
}

export async function editarPortfolio(id: number, nomeBruto: string, cor: string): Promise<string | undefined> {
  const { portfolio } = await portfolioVisivel(id);
  if (!portfolio) return "Portfólio não encontrado.";
  const nome = nomeLimpo(nomeBruto);
  if (!nome) return "Dê um nome ao portfólio.";
  if (!CORES_PORTFOLIO.includes(cor)) return "Escolha uma das cores.";
  await db.portfolio.update({ where: { id }, data: { nome, cor } });
  refresh();
}

/** Exclui: quem criou o portfólio ou quem administra a pasta. */
export async function excluirPortfolio(id: number): Promise<string | undefined> {
  const { empresa, portfolio } = await portfolioVisivel(id);
  if (!portfolio) return "Portfólio não encontrado.";
  const eu = empresa.recrutador.id;
  if (portfolio.criadorId !== eu && !podeAdministrar(portfolio.pasta, eu)) return "Só quem criou o portfólio ou a pasta pode excluí-lo.";
  await db.portfolio.delete({ where: { id } });
  refresh();
}

export async function adicionarAoPortfolio(id: number, login: string): Promise<string | undefined> {
  const { empresa, portfolio } = await portfolioVisivel(id);
  if (!portfolio) return "Portfólio não encontrado.";
  const [fav] = await soFavoritos(empresa.id, [login.trim().replace(/^@/, "")]);
  if (!fav) return "Só candidatos salvos nos favoritos entram no portfólio.";
  await db.portfolioCandidato.upsert({
    where: { portfolioId_githubLogin: { portfolioId: id, githubLogin: fav } },
    update: {},
    create: { portfolioId: id, githubLogin: fav },
  });
  refresh();
}

/** Tira o candidato do portfólio; as anotações sobre ele ficam guardadas. */
export async function removerDoPortfolio(id: number, login: string): Promise<string | undefined> {
  const { portfolio } = await portfolioVisivel(id);
  if (!portfolio) return "Portfólio não encontrado.";
  await db.portfolioCandidato.deleteMany({ where: { portfolioId: id, githubLogin: login } });
  refresh();
}

export async function adicionarNota(id: number, tipo: string, textoBruto: string, login: string | null): Promise<string | undefined> {
  const { empresa, portfolio } = await portfolioVisivel(id);
  if (!portfolio) return "Portfólio não encontrado.";
  const texto = textoBruto.trim();
  if (!TIPOS.includes(tipo)) return "Tipo de anotação inválido.";
  if (!texto) return "Escreva a anotação.";
  if (texto.length > MAX_TEXTO) return `A anotação pode ter até ${MAX_TEXTO} caracteres.`;
  if (login && !(await db.portfolioCandidato.findUnique({ where: { portfolioId_githubLogin: { portfolioId: id, githubLogin: login } } }))) {
    return "Este candidato não está no portfólio.";
  }
  await db.notaPortfolio.create({ data: { portfolioId: id, tipo, texto, githubLogin: login, recrutadorId: empresa.recrutador.id } });
  refresh();
}

/** Só o autor exclui a anotação (ou qualquer um, se o perfil do autor foi removido). */
export async function excluirNota(notaId: number): Promise<string | undefined> {
  const empresa = await empresaAtual();
  const { count } = await db.notaPortfolio.deleteMany({
    where: {
      id: notaId,
      portfolio: { pasta: pastasVisiveis(empresa.id, empresa.recrutador.id) },
      OR: [{ recrutadorId: empresa.recrutador.id }, { recrutadorId: null }],
    },
  });
  if (!count) return "Só quem escreveu pode excluir esta anotação.";
  refresh();
}

export async function registrarContato(dados: {
  login: string;
  canal: string;
  resultado: string;
  observacao: string;
  portfolioId: number | null;
}): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(dados.login)) return "Usuário inválido.";
  if (!(dados.canal in CANAIS)) return "Escolha o canal do contato.";
  if (!(dados.resultado in RESULTADOS)) return "Escolha o resultado.";
  const observacao = dados.observacao.trim();
  if (observacao.length > MAX_TEXTO) return `A observação pode ter até ${MAX_TEXTO} caracteres.`;
  if (dados.portfolioId !== null && !(await portfolioVisivel(dados.portfolioId)).portfolio) return "Portfólio não encontrado.";
  await db.contato.create({
    data: {
      empresaId: empresa.id,
      recrutadorId: empresa.recrutador.id,
      portfolioId: dados.portfolioId,
      githubLogin: dados.login,
      canal: dados.canal,
      resultado: dados.resultado,
      observacao: observacao || null,
    },
  });
  refresh();
}

/**
 * O resultado de uma abordagem muda com o tempo (sem resposta -> entrevista); qualquer recrutador da empresa atualiza.
 * Guarda quem mudou: a tela mostra nome e foto quando não foi quem registrou.
 */
export async function atualizarResultado(contatoId: number, resultado: string): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!(resultado in RESULTADOS)) return "Resultado inválido.";
  const { count } = await db.contato.updateMany({
    where: { id: contatoId, empresaId: empresa.id },
    data: { resultado, alteradoPorId: empresa.recrutador.id },
  });
  if (!count) return "Contato não encontrado.";
  refresh();
}

export async function excluirContato(contatoId: number): Promise<string | undefined> {
  const empresa = await empresaAtual();
  const { count } = await db.contato.deleteMany({
    where: { id: contatoId, empresaId: empresa.id, OR: [{ recrutadorId: empresa.recrutador.id }, { recrutadorId: null }] },
  });
  if (!count) return "Só quem registrou pode excluir este contato.";
  refresh();
}

const TELEFONE = /^[\d\s()+.-]{8,25}$/;

/** Telefone, LinkedIn e outro contato que o recrutador conseguiu fora do GitHub. Vazio apaga o campo. */
export async function salvarContatoCandidato(login: string, f: { telefone: string; linkedin: string; outro: string }): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return "Usuário inválido.";
  const telefone = f.telefone.trim();
  const linkedin = f.linkedin.trim();
  const outro = f.outro.trim().slice(0, 200);
  if (telefone && !TELEFONE.test(telefone)) return "Telefone inválido: use só números, espaços, +, ( ) e -.";
  if (linkedin && !/^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/\S+$/i.test(linkedin)) return "O LinkedIn deve ser um link (https://linkedin.com/in/...).";
  const dados = { telefone: telefone || null, linkedin: linkedin.slice(0, 200) || null, outro: outro || null };
  await db.contatoCandidato.upsert({
    where: { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } },
    update: dados,
    create: { empresaId: empresa.id, githubLogin: login, ...dados },
  });
  refresh();
}
