"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { cnpjValido } from "@/lib/cnpj";
import { erroSenha } from "@/lib/senha";
import { ehPeriodo, ehPlano, pago } from "@/lib/planos";
import { criarSessao, criarSessaoAdmin, encerrarSessao, encerrarSessaoAdmin } from "@/lib/session";

// `valores` devolve o que foi digitado (nunca a senha), pois o React limpa o formulário após a ação.
export type Estado = { erro?: string; valores?: Record<string, string> } | undefined;

const campo = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const HASH_FALSO = bcrypt.hashSync("oasis-sem-conta", 10);

export async function cadastrar(_: Estado, f: FormData): Promise<Estado> {
  const nome = campo(f, "nome");
  const cnpj = campo(f, "cnpj").replace(/\D/g, "");
  const email = campo(f, "email").toLowerCase();
  const senha = String(f.get("senha") ?? "");
  const adminEmail = campo(f, "adminEmail").toLowerCase();
  const adminSenha = String(f.get("adminSenha") ?? "");
  const plano = campo(f, "plano");
  const periodo = campo(f, "periodo");
  const valores = { nome, cnpj: campo(f, "cnpj"), email, adminEmail, plano, periodo };

  if (nome.length < 2) return { erro: "Informe o nome da empresa.", valores };
  if (!cnpjValido(cnpj)) return { erro: "CNPJ inválido.", valores };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { erro: "E-mail dos recrutadores inválido.", valores };
  const fraca = erroSenha(senha);
  if (fraca) return { erro: `Senha dos recrutadores: ${fraca}`, valores };
  if (!/^\S+@\S+\.\S+$/.test(adminEmail)) return { erro: "E-mail do administrador inválido.", valores };
  const fracaAdmin = erroSenha(adminSenha);
  if (fracaAdmin) return { erro: `Senha do administrador: ${fracaAdmin}`, valores };
  if (adminSenha === senha) return { erro: "Use uma senha de administrador diferente da senha dos recrutadores.", valores };
  if (!ehPlano(plano) || !ehPeriodo(periodo)) return { erro: "Escolha um plano.", valores };

  // Toda conta nasce no Gratuito; o plano pago só vale depois do pagamento (simulado).
  const gratuito = await db.plano.findUniqueOrThrow({ where: { nome: "Gratuito" } });

  let id: number;
  try {
    ({ id } = await db.empresa.create({
      data: {
        nome,
        cnpj,
        email,
        senhaHash: await bcrypt.hash(senha, 10),
        adminEmail,
        adminSenhaHash: await bcrypt.hash(adminSenha, 10),
        planoId: gratuito.id,
      },
    }));
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { erro: "Já existe uma empresa com esse CNPJ ou com um desses e-mails.", valores };
    }
    throw e;
  }

  await criarSessao(id);
  await criarSessaoAdmin(id);
  redirect(pago(plano) ? `/admin/pagamento?plano=${plano}&periodo=${periodo}` : "/perfis");
}

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const email = campo(f, "email").toLowerCase();
  const senha = String(f.get("senha") ?? "");
  const empresa = await db.empresa.findUnique({ where: { email } });

  // Sempre roda o bcrypt (contra um hash falso se o e-mail não existe), para a resposta
  // demorar o mesmo e não revelar quais e-mails têm conta. Mesma mensagem nos dois casos.
  const senhaOk = await bcrypt.compare(senha, empresa?.senhaHash ?? HASH_FALSO);
  if (!empresa || !senhaOk) {
    return { erro: "E-mail ou senha incorretos.", valores: { email } };
  }

  await criarSessao(empresa.id);
  redirect("/perfis");
}

export async function sair() {
  await encerrarSessao();
  redirect("/");
}

export async function entrarAdmin(_: Estado, f: FormData): Promise<Estado> {
  const email = campo(f, "email").toLowerCase();
  const senha = String(f.get("senha") ?? "");
  const empresa = await db.empresa.findUnique({ where: { adminEmail: email } });
  // Mesmo cuidado do login dos recrutadores: sempre compara e a mensagem não diz o que errou.
  const senhaOk = await bcrypt.compare(senha, empresa?.adminSenhaHash ?? HASH_FALSO);
  if (!empresa || !senhaOk) return { erro: "E-mail ou senha incorretos.", valores: { email } };
  await criarSessaoAdmin(empresa.id);
  redirect("/admin");
}

export async function sairAdmin() {
  await encerrarSessaoAdmin();
  redirect("/");
}
