import { Suspense } from "react";
import { salvarEmpresa, trocarSenhaAdmin, trocarSenhaRecrutadores } from "@/app/actions/admin";
import Carregando from "@/components/Carregando";
import { FormEmailAdmin } from "@/components/AdminForms";
import { FormEmpresa, FormSenha } from "@/components/Configuracoes";
import { adminAtual } from "@/lib/session";

export const metadata = { title: "Empresa — Administração Oásis" };

export default function Empresa() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Empresa</h1>
      <p className="subtitulo mt-2">Dados da empresa, o acesso dos recrutadores e o seu acesso de administrador.</p>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

function Secao({ titulo, descricao, children }: { titulo: string; descricao: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{titulo}</h2>
      <p className="subtitulo mt-1">{descricao}</p>
      <div className="card mt-4 space-y-6 p-5">{children}</div>
    </section>
  );
}

async function Conteudo() {
  const empresa = await adminAtual();
  return (
    <>
      <Secao titulo="Empresa e acesso dos recrutadores" descricao={`CNPJ ${empresa.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5")}. Mudanças pedem a senha do administrador.`}>
        <FormEmpresa nome={empresa.nome} email={empresa.email} acao={salvarEmpresa} rotuloSenha="Senha do administrador, para confirmar" />
        <div className="border-t border-border pt-6">
          <FormSenha acao={trocarSenhaRecrutadores} rotuloAtual="Senha do administrador" botao="Trocar senha dos recrutadores" />
        </div>
      </Secao>

      <Secao titulo="Acesso do administrador" descricao="O e-mail e a senha desta área.">
        <FormEmailAdmin email={empresa.adminEmail ?? ""} />
        <div className="border-t border-border pt-6">
          <FormSenha acao={trocarSenhaAdmin} rotuloAtual="Senha atual do administrador" botao="Trocar senha do administrador" />
        </div>
      </Secao>
    </>
  );
}
