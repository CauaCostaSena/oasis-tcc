import { Suspense } from "react";
import Carregando from "@/components/Carregando";
import { LinhaRecrutador, NovoRecrutador } from "@/components/AdminForms";
import { adminAtual } from "@/lib/session";

export const metadata = { title: "Recrutadores — Administração Oásis" };

export default function Recrutadores() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Recrutadores</h1>
      <p className="subtitulo mt-2">Crie, renomeie, troque o PIN ou exclua os perfis da equipe.</p>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const empresa = await adminAtual();
  const limite = empresa.plano.limiteRecrutadores;
  const cheio = limite >= 0 && empresa.recrutadores.length >= limite;
  return (
    <>
      <section className="card mt-8 p-5">
        <h2 className="font-semibold">Novo recrutador</h2>
        <p className="mt-1 text-xs text-muted">
          {empresa.recrutadores.length} de {limite < 0 ? "ilimitados" : limite} no plano {empresa.plano.nome}.
          {cheio && " Para criar mais, mude de plano ou exclua um perfil."}
        </p>
        {!cheio && (
          <div className="mt-4">
            <NovoRecrutador />
          </div>
        )}
      </section>

      <section className="card mt-6 px-5 py-1">
        {empresa.recrutadores.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Nenhum recrutador ainda.</p>
        ) : (
          empresa.recrutadores.map((r) => <LinhaRecrutador key={r.id} id={r.id} nome={r.nome} />)
        )}
      </section>
    </>
  );
}
