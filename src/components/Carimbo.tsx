"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { decidirCarimbo } from "@/app/actions/candidatos";
import Avatar, { type RecrutadorAvatar } from "@/components/Avatar";
import { Pendente } from "@/components/Carregando";

export type DadosCarimbo = {
  pastaId: number;
  pasta: string;
  login: string;
  carimbo: string; // texto curto do carimbo
  rotulo: string; // motivo por extenso
  texto: string | null;
  quem: RecrutadorAvatar | null;
  quando: string;
};

/**
 * Carimbo vermelho sobre o card: um colega tirou o candidato das pastas dele com este motivo.
 * Clicar mostra o motivo completo e deixa o dono da pasta decidir: manter ou tirar desta pasta.
 */
export default function Carimbo({ c }: { c: DadosCarimbo }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [pendente, iniciar] = useTransition();

  const decidir = (manter: boolean) =>
    iniciar(async () => {
      const erro = await decidirCarimbo(c.pastaId, c.login, manter);
      if (erro) return void toast.error(erro);
      dialogo.current?.close();
      toast.success(manter ? `@${c.login} mantido na pasta ${c.pasta}.` : `@${c.login} removido da pasta ${c.pasta}.`);
    });

  return (
    <>
      <button type="button" className="carimbo" onClick={() => dialogo.current?.showModal()} aria-haspopup="dialog" aria-label={`${c.carimbo}: ver o motivo`}>
        {c.carimbo}
      </button>
      <dialog ref={dialogo} className="popup" aria-labelledby={`carimbo-${c.pastaId}-${c.login}`}>
        <div className="space-y-4 p-6">
          <span className="carimbo carimbo-grande" aria-hidden>
            {c.carimbo}
          </span>
          <h2 id={`carimbo-${c.pastaId}-${c.login}`} className="text-lg font-bold">
            {c.rotulo}
          </h2>
          {c.texto && <p className="whitespace-pre-line rounded-xl bg-surface-2 p-3 text-sm">{c.texto}</p>}
          <p className="flex items-center gap-2 text-sm text-muted">
            {c.quem && <Avatar r={c.quem} tamanho={24} />}
            <span>
              {c.quem ? <span className="font-semibold text-foreground">{c.quem.nome}</span> : "Um colega"} tirou @{c.login} das pastas dele em {c.quando}.
            </span>
          </p>
          <p className="text-sm text-muted">Ele continua na pasta {c.pasta}. Você decide se mantém ou remove.</p>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-ghost">
              Fechar
            </button>
            <button type="button" disabled={pendente} onClick={() => decidir(false)} className="btn btn-outline">
              Remover desta pasta
            </button>
            <button type="button" disabled={pendente} onClick={() => decidir(true)} className="btn btn-primary">
              {pendente ? <Pendente texto="Salvando" /> : "Manter candidato"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
