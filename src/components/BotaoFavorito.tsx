"use client";

import { useRef, useState, useTransition } from "react";
import { motion } from "motion/react";
import { Bookmark, FolderOpen } from "lucide-react";
import { toast } from "sonner";
import { alternarFavorito, type RespostaFavorito } from "@/app/actions/candidatos";

type EmPortfolios = NonNullable<RespostaFavorito["emPortfolios"]>;

export default function BotaoFavorito({
  login,
  favorito,
  rotulo,
}: {
  login: string;
  favorito: boolean;
  rotulo?: boolean; // texto ao lado do ícone (página de perfil)
}) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const [pergunta, setPergunta] = useState<EmPortfolios>();
  const dialogo = useRef<HTMLDialogElement>(null);

  const rodar = (modo?: "so_favoritos" | "tudo") =>
    iniciar(async () => {
      const r = await alternarFavorito(login, modo);
      setErro(r.erro);
      if (r.erro) return void toast.error(r.erro);
      if (r.emPortfolios) {
        setPergunta(r.emPortfolios);
        return dialogo.current?.showModal();
      }
      dialogo.current?.close();
      if (!favorito) toast.success(`@${login} salvo nos favoritos.`);
      else toast.success(modo === "tudo" ? `@${login} removido dos favoritos e dos portfólios.` : `@${login} removido dos favoritos.`);
    });

  return (
    <div>
      <motion.button
        whileTap={{ scale: 0.85 }}
        onClick={() => rodar()}
        disabled={pendente}
        aria-pressed={favorito}
        aria-label={favorito ? "Remover dos favoritos" : "Favoritar"}
        className={`btn ${favorito ? "btn-primary" : "btn-outline"} ${rotulo ? "" : "btn-icone"}`}
      >
        <motion.span
          key={String(favorito)}
          initial={{ scale: 0.4, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 15 }}
          className="flex"
        >
          <Bookmark size={18} fill={favorito ? "currentColor" : "none"} />
        </motion.span>
        {rotulo && (favorito ? "Favoritado" : "Favoritar")}
      </motion.button>
      {erro && (
        <p role="alert" className="alerta mt-1 !px-2 !py-1 text-xs">
          {erro}
        </p>
      )}

      <dialog ref={dialogo} className="popup" aria-labelledby={`remover-${login}`}>
        {pergunta && (
          <div className="space-y-4 p-6">
            <h2 id={`remover-${login}`} className="text-lg font-bold">
              Remover @{login} dos favoritos?
            </h2>
            <div>
              <p className="text-sm text-muted">
                {pergunta.portfolios.length === 1 ? "Ele também está neste portfólio:" : "Ele também está nestes portfólios:"}
              </p>
              <ul className="mt-2 space-y-1.5">
                {pergunta.portfolios.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 text-sm">
                    <FolderOpen size={14} className="shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="font-semibold">{p.nome}</span> <span className="text-muted">na pasta {p.pasta}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {pergunta.restritos > 0 && (
                <p className="mt-2 text-xs text-muted">
                  E em {pergunta.restritos} {pergunta.restritos === 1 ? "portfólio" : "portfólios"} de pasta restrita, que não muda.
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-ghost">
                Cancelar
              </button>
              <button type="button" disabled={pendente} onClick={() => rodar("so_favoritos")} className="btn btn-outline">
                Só dos favoritos
              </button>
              <button type="button" disabled={pendente} onClick={() => rodar("tudo")} className="btn btn-primary">
                Dos favoritos e dos portfólios
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
