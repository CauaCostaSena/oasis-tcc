"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cartaoValido, ehPeriodo, ehPlano, pago, precoCentavos, somarPeriodo, validadeOk } from "@/lib/planos";
import { erroSenha } from "@/lib/senha";
import { adminAtual } from "@/lib/session";

// Ações da área do administrador. Devolvem a mensagem de erro, ou undefined quando deu certo.

const PIN_VALIDO = /^\d{4}$/;
const EMAIL_VALIDO = /^\S+@\S+\.\S+$/;

/** Recrutador da empresa do administrador, ou null (nunca mexe em outra empresa). */
async function recrutadorDaEmpresa(id: number) {
  const empresa = await adminAtual();
  return empresa.recrutadores.find((r) => r.id === id) ?? null;
}

export async function criarRecrutador(nome: string, pin: string): Promise<string | undefined> {
  const empresa = await adminAtual();
  const n = nome.trim();
  if (n.length < 2 || n.length > 40) return "O nome deve ter de 2 a 40 caracteres.";
  if (!PIN_VALIDO.test(pin)) return "O PIN deve ter 4 números.";
  const limite = empresa.plano.limiteRecrutadores;
  if (limite >= 0 && empresa.recrutadores.length >= limite) return `O plano ${empresa.plano.nome} permite até ${limite} recrutadores.`;
  await db.recrutador.create({ data: { empresaId: empresa.id, nome: n, pinHash: await bcrypt.hash(pin, 10) } });
  refresh();
}

export async function renomearRecrutador(id: number, nome: string): Promise<string | undefined> {
  const r = await recrutadorDaEmpresa(id);
  if (!r) return "Recrutador não encontrado.";
  const n = nome.trim();
  if (n.length < 2 || n.length > 40) return "O nome deve ter de 2 a 40 caracteres.";
  await db.recrutador.update({ where: { id }, data: { nome: n } });
  refresh();
}

/** O administrador define o PIN sem saber o antigo (ex.: o recrutador esqueceu). */
export async function definirPin(id: number, pin: string): Promise<string | undefined> {
  const r = await recrutadorDaEmpresa(id);
  if (!r) return "Recrutador não encontrado.";
  if (!PIN_VALIDO.test(pin)) return "O PIN deve ter 4 números.";
  await db.recrutador.update({ where: { id }, data: { pinHash: await bcrypt.hash(pin, 10) } });
}

/** Buscas, contatos, favoritos e comentários do recrutador ficam na empresa, sem autor. */
export async function excluirRecrutador(id: number): Promise<string | undefined> {
  const r = await recrutadorDaEmpresa(id);
  if (!r) return "Recrutador não encontrado.";
  await db.recrutador.delete({ where: { id } });
  refresh();
}

async function confirmarAdmin(senha: string) {
  const empresa = await adminAtual();
  return (await bcrypt.compare(senha, empresa.adminSenhaHash ?? "")) ? empresa : null;
}

/** Nome da empresa e e-mail que os recrutadores usam para entrar. */
export async function salvarEmpresa(nome: string, email: string, senhaAdmin: string): Promise<string | undefined> {
  const n = nome.trim();
  const e = email.trim().toLowerCase();
  if (n.length < 2) return "Informe o nome da empresa.";
  if (!EMAIL_VALIDO.test(e)) return "E-mail inválido.";
  const empresa = await confirmarAdmin(senhaAdmin);
  if (!empresa) return "Senha do administrador incorreta.";
  try {
    await db.empresa.update({ where: { id: empresa.id }, data: { nome: n, email: e } });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return "Já existe uma empresa com esse e-mail.";
    throw err;
  }
  refresh();
}

/** Nova senha dos recrutadores; confirma com a senha do administrador. */
export async function trocarSenhaRecrutadores(senhaAdmin: string, nova: string): Promise<string | undefined> {
  const empresa = await confirmarAdmin(senhaAdmin);
  if (!empresa) return "Senha do administrador incorreta.";
  const fraca = erroSenha(nova);
  if (fraca) return fraca;
  if (await bcrypt.compare(nova, empresa.adminSenhaHash ?? "")) return "Use uma senha diferente da do administrador.";
  await db.empresa.update({ where: { id: empresa.id }, data: { senhaHash: await bcrypt.hash(nova, 10) } });
}

export async function salvarEmailAdmin(email: string, senhaAdmin: string): Promise<string | undefined> {
  const e = email.trim().toLowerCase();
  if (!EMAIL_VALIDO.test(e)) return "E-mail inválido.";
  const empresa = await confirmarAdmin(senhaAdmin);
  if (!empresa) return "Senha do administrador incorreta.";
  try {
    await db.empresa.update({ where: { id: empresa.id }, data: { adminEmail: e } });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return "Esse e-mail já é de outro administrador.";
    throw err;
  }
  refresh();
}

export async function trocarSenhaAdmin(atual: string, nova: string): Promise<string | undefined> {
  const empresa = await confirmarAdmin(atual);
  if (!empresa) return "Senha atual incorreta.";
  const fraca = erroSenha(nova);
  if (fraca) return fraca;
  if (await bcrypt.compare(nova, empresa.senhaHash)) return "Use uma senha diferente da dos recrutadores.";
  await db.empresa.update({ where: { id: empresa.id }, data: { adminSenhaHash: await bcrypt.hash(nova, 10) } });
}

/**
 * Durante um período pago o plano não muda: a escolha fica agendada para o vencimento.
 * Gratuito = cancelar (no vencimento volta ao Gratuito). O mesmo plano e período = renovar normalmente.
 */
export async function agendarPlano(plano: string, periodo: string): Promise<string | undefined> {
  const empresa = await adminAtual();
  if (!ehPlano(plano) || !ehPeriodo(periodo)) return "Escolha um plano.";
  if (!empresa.planoAte) return "Sem plano pago em andamento: escolha o plano e vá para o pagamento.";
  const mesmo = plano === empresa.plano.nome && periodo === empresa.periodo;
  const alvo = await db.plano.findUniqueOrThrow({ where: { nome: plano } });
  await db.empresa.update({
    where: { id: empresa.id },
    data: mesmo ? { proximoPlanoId: null, proximoPeriodo: null } : { proximoPlanoId: alvo.id, proximoPeriodo: periodo },
  });
  refresh();
}

export type EstadoPagamento = { erro?: string } | undefined;

/** Pagamento simulado: confere os dados como uma loja faria, mas nada é cobrado nem guardado além do final do cartão. */
export async function pagar(_: EstadoPagamento, f: FormData): Promise<EstadoPagamento> {
  const empresa = await adminAtual();
  const plano = String(f.get("plano") ?? "");
  const periodo = String(f.get("periodo") ?? "");
  const metodo = String(f.get("metodo") ?? "");
  if (!ehPlano(plano) || !ehPeriodo(periodo) || !pago(plano)) return { erro: "Plano inválido." };
  if (empresa.planoAte && empresa.planoAte > new Date()) return { erro: "Já existe um plano pago em andamento. Agende a troca na tela do plano." };

  let detalhe: string;
  if (metodo === "cartao") {
    const numero = String(f.get("numero") ?? "").replace(/\D/g, "");
    if (!cartaoValido(numero)) return { erro: "Número do cartão inválido." };
    if (String(f.get("titular") ?? "").trim().length < 3) return { erro: "Informe o nome impresso no cartão." };
    if (!validadeOk(String(f.get("validade") ?? ""))) return { erro: "Validade inválida ou vencida (use MM/AA)." };
    if (!/^\d{3,4}$/.test(String(f.get("cvv") ?? ""))) return { erro: "CVV inválido." };
    detalhe = `final ${numero.slice(-4)}`;
  } else if (metodo === "boleto" || metodo === "pix") {
    detalhe = metodo === "boleto" ? "boleto" : "Pix";
  } else return { erro: "Escolha a forma de pagamento." };

  const agora = new Date();
  const alvo = await db.plano.findUniqueOrThrow({ where: { nome: plano } });
  await db.$transaction([
    db.pagamento.create({ data: { empresaId: empresa.id, plano, periodo, valorCentavos: precoCentavos(plano, periodo), metodo, detalhe } }),
    db.empresa.update({
      where: { id: empresa.id },
      data: { planoId: alvo.id, periodo, planoAte: somarPeriodo(agora, periodo), proximoPlanoId: null, proximoPeriodo: null },
    }),
  ]);
  redirect("/admin/plano?pago=1");
}
