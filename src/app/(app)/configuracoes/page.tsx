import { Suspense } from "react";
import Carregando from "@/components/Carregando";
import { EscolhaTema, FormEmpresa, FormFoto, FormNome, FormPin, FormSenha, SwitchAvisos } from "@/components/Configuracoes";
import { empresaAtual } from "@/lib/session";

export const metadata = { title: "Configurações — Oásis" };

export default function Configuracoes() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Configurações</h1>
      <p className="subtitulo mt-2">Seu perfil, os dados da empresa, a aparência e os avisos.</p>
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
  const empresa = await empresaAtual();
  const eu = empresa.recrutador;
  return (
    <>
      <Secao titulo="Meu perfil" descricao={`Vale só para o perfil ${eu.nome}.`}>
        {/* Só o necessário: o resto do recrutador (hash do PIN) não pode ir para o navegador. */}
        <FormFoto r={{ id: eu.id, nome: eu.nome, fotoEm: eu.fotoEm }} />
        <FormNome nome={eu.nome} />
        <div className="border-t border-border pt-6">
          <FormPin />
        </div>
      </Secao>

      <Secao titulo="Empresa" descricao="Vale para todos os recrutadores. Mudanças pedem a senha da empresa.">
        <FormEmpresa nome={empresa.nome} email={empresa.email} />
        <div className="border-t border-border pt-6">
          <FormSenha />
        </div>
      </Secao>

      <Secao titulo="Aparência" descricao="Fica salvo neste navegador. O botão do topo também troca entre claro e escuro.">
        <EscolhaTema />
      </Secao>

      <Secao titulo="Avisos" descricao="Vale só para o seu perfil.">
        <SwitchAvisos ligado={eu.avisos} />
      </Secao>
    </>
  );
}
