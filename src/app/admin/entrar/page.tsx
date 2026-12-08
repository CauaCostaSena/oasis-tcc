import type { Metadata } from "next";
import { entrarAdmin } from "@/app/actions/auth";
import FormularioAuth from "@/components/FormularioAuth";

export const metadata: Metadata = { title: "Entrar como administrador — Oásis" };

export default function EntrarAdmin() {
  return (
    <FormularioAuth
      titulo="Administração"
      subtitulo="Acesso dos gestores: relatórios, recrutadores, dados da empresa e plano."
      acao={entrarAdmin}
      botao="Entrar"
      campos={[
        { name: "email", label: "E-mail do administrador", type: "email", autoComplete: "email" },
        { name: "senha", label: "Senha do administrador", type: "password", autoComplete: "current-password" },
      ]}
      rodape={{ texto: "É recrutador?", link: "Entrar como recrutador", href: "/login" }}
    />
  );
}
