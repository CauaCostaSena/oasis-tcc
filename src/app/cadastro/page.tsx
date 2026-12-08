import type { Metadata } from "next";
import { cadastrar } from "@/app/actions/auth";
import FormularioAuth from "@/components/FormularioAuth";

export const metadata: Metadata = { title: "Cadastrar empresa — Oásis" };

export default function Cadastro() {
  return (
    <FormularioAuth
      titulo="Cadastrar empresa"
      subtitulo="Crie a conta da sua empresa e comece a buscar."
      acao={cadastrar}
      botao="Criar conta"
      campos={[
        { name: "nome", label: "Nome da empresa", autoComplete: "organization" },
        { name: "cnpj", label: "CNPJ", placeholder: "00.000.000/0000-00" },
        {
          name: "email",
          label: "E-mail dos recrutadores",
          type: "email",
          autoComplete: "email",
          grupo: { titulo: "Acesso dos recrutadores", texto: "A equipe entra com este e-mail e senha e depois escolhe o próprio perfil com PIN." },
        },
        { name: "senha", label: "Senha dos recrutadores", type: "password", autoComplete: "new-password", medidor: true },
        {
          name: "adminEmail",
          label: "E-mail do administrador",
          type: "email",
          autoComplete: "off",
          grupo: { titulo: "Acesso do administrador", texto: "Para os gestores: relatórios, recrutadores, dados da empresa e plano. Entra por outra tela." },
        },
        { name: "adminSenha", label: "Senha do administrador", type: "password", autoComplete: "new-password", medidor: true },
      ]}
      planos
      rodape={{ texto: "Já tem conta?", link: "Entrar", href: "/login" }}
    />
  );
}
