"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Bookmark, FolderOpen, Lock } from "lucide-react";
import { toast } from "sonner";
import {
  pastasDoFavorito,
  removerFavorito,
  salvarPastas,
  type EstadoFavorito,
  type PerguntaRemocao,
} from "@/app/actions/candidatos";
import Carregando, { Pendente } from "@/components/Carregando";
import { NeonCheckbox } from "@/components/Controles";
import { MOTIVOS_REMOCAO, type MotivoRemocao } from "@/lib/visibilidade";

type Motivo = MotivoRemocao | "organizando";

/**
 * Favoritar abre a escolha de pastas (o candidato pode ficar em várias). Já salvo, o mesmo pop-up
 * mostra as pastas marcadas e o botão de remover, que pergunta sobre portfólios e, se o candidato
 * continua em pastas restritas de colegas, pede o motivo (vira carimbo para eles).
 */
export default function BotaoFavorito({ login, favorito, rotulo }: { login: string; favorito: boolean; rotulo?: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [estado, setEstado] = useState<EstadoFavorito>();
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [pergunta, setPergunta] = useState<PerguntaRemocao>();
  const [modo, setModo] = useState<"so_favoritos" | "tudo">("so_favoritos");
  const [motivo, setMotivo] = useState<Motivo>();
  const [texto, setTexto] = useState("");
  const dialogo = useRef<HTMLDialogElement>(null);

  const abrir = () => {
    setEstado(undefined);
    setPergunta(undefined);
    dialogo.current?.showModal();
    iniciar(async () => {
      const r = await pastasDoFavorito(login);
      if (r.erro) {
        dialogo.current?.close();
        return void toast.error(r.erro);
      }
      setEstado(r);
      setMarcadas(new Set(r.pastas.filter((p) => p.marcada).map((p) => p.id)));
    });
  };

  const salvar = () =>
    iniciar(async () => {
      const erro = await salvarPastas(login, [...marcadas]);
      if (erro) return void toast.error(erro);
      dialogo.current?.close();
      const n = marcadas.size;
      toast.success(n ? `@${login} salvo em ${n} ${n === 1 ? "pasta" : "pastas"}.` : `@${login} salvo em Todos os favoritos.`);
    });

  const remover = (confirmado: boolean) =>
    iniciar(async () => {
      const r = await removerFavorito(login, confirmado ? { modo, motivo, texto } : {});
      if (r.erro) return void toast.error(r.erro);
      if (r.pergunta) {
        setPergunta(r.pergunta);
        setModo("so_favoritos");
        setMotivo(undefined);
        setTexto("");
        return;
      }
      dialogo.current?.close();
      toast.success(`@${login} removido dos seus favoritos.`);
    });

  const precisaTexto = motivo === "outro" && !texto.trim();
  const podeConfirmar = !pergunta?.pastasRestritas || (motivo && !precisaTexto);

  return (
    <div>
      <motion.button
        whileTap={{ scale: 0.85 }}
        onClick={abrir}
        aria-label={favorito ? `Pastas de @${login}` : `Favoritar @${login}`}
        aria-haspopup="dialog"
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

      <dialog ref={dialogo} className="popup" aria-labelledby={`fav-${login}`}>
        <div className="space-y-4 p-6">
          {!estado ? (
            <Carregando tamanho={32} className="min-h-40" />
          ) : !pergunta ? (
            <>
              <div>
                <h2 id={`fav-${login}`} className="text-lg font-bold">
                  {estado.salvo ? `Pastas de @${login}` : `Salvar @${login}`}
                </h2>
                <p className="mt-1 text-sm text-muted">Marque as pastas onde o candidato deve ficar. Ele aparece também em Todos os favoritos.</p>
              </div>
              {estado.pastas.length ? (
                <ul className="lista-escolha">
                  {estado.pastas.map((p) => (
                    <li key={p.id}>
                      <label>
                        <NeonCheckbox
                          checked={marcadas.has(p.id)}
                          onChange={(e) => {
                            const s = new Set(marcadas);
                            if (e.target.checked) s.add(p.id);
                            else s.delete(p.id);
                            setMarcadas(s);
                          }}
                        />
                        <FolderOpen size={16} className="text-primary" aria-hidden />
                        <span className="flex-1 truncate">{p.nome}</span>
                        {p.restrita && <Lock size={13} className="text-muted" aria-label="Pasta restrita" />}
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">
                  Você ainda não tem pastas. O candidato fica em Todos os favoritos;{" "}
                  <Link href="/favoritos" className="text-primary underline">
                    crie uma pasta em Favoritos
                  </Link>
                  .
                </p>
              )}
              {estado.restritas > 0 && (
                <p className="text-xs text-muted">
                  Também está em {estado.restritas} {estado.restritas === 1 ? "pasta restrita" : "pastas restritas"} de colegas, que não mudam aqui.
                </p>
              )}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                {estado.salvo && (
                  <button type="button" disabled={pendente} onClick={() => remover(false)} className="btn btn-ghost mr-auto text-danger">
                    Remover dos favoritos
                  </button>
                )}
                <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-ghost">
                  Cancelar
                </button>
                <button type="button" disabled={pendente} onClick={salvar} className="btn btn-primary">
                  {pendente ? <Pendente texto="Salvando" /> : "Salvar"}
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 id={`fav-${login}`} className="text-lg font-bold">
                Remover @{login} dos seus favoritos?
              </h2>
              {pergunta.portfolios.length > 0 && (
                <fieldset className="space-y-2">
                  <legend className="text-sm text-muted">
                    {pergunta.portfolios.length === 1 ? "Ele também está neste portfólio:" : "Ele também está nestes portfólios:"}
                  </legend>
                  <ul className="space-y-1.5">
                    {pergunta.portfolios.map((p) => (
                      <li key={p.id} className="flex items-center gap-2 text-sm">
                        <FolderOpen size={14} className="shrink-0 text-primary" aria-hidden />
                        <span>
                          <span className="font-semibold">{p.nome}</span> <span className="text-muted">na pasta {p.pasta}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="lista-escolha">
                    {(["so_favoritos", "tudo"] as const).map((m) => (
                      <label key={m}>
                        <input type="radio" name={`modo-${login}`} className="radio" checked={modo === m} onChange={() => setModo(m)} />
                        <span>{m === "tudo" ? "Tirar também desses portfólios" : "Manter nos portfólios"}</span>
                      </label>
                    ))}
                  </div>
                  {pergunta.restritos > 0 && (
                    <p className="text-xs text-muted">
                      E em {pergunta.restritos} {pergunta.restritos === 1 ? "portfólio" : "portfólios"} de pasta restrita, que não muda.
                    </p>
                  )}
                </fieldset>
              )}
              {pergunta.pastasRestritas > 0 && (
                <fieldset className="space-y-2">
                  <legend className="text-sm">
                    Ele continua em {pergunta.pastasRestritas} {pergunta.pastasRestritas === 1 ? "pasta restrita" : "pastas restritas"} de colegas.{" "}
                    <span className="text-muted">Por que você está tirando? O motivo aparece como carimbo para eles.</span>
                  </legend>
                  <div className="lista-escolha">
                    {(Object.keys(MOTIVOS_REMOCAO) as MotivoRemocao[]).map((k) => (
                      <label key={k}>
                        <input type="radio" name={`motivo-${login}`} className="radio" checked={motivo === k} onChange={() => setMotivo(k)} />
                        <span className="flex-1">{MOTIVOS_REMOCAO[k].rotulo}</span>
                        <span className="carimbo-mini">{MOTIVOS_REMOCAO[k].carimbo}</span>
                      </label>
                    ))}
                    <label>
                      <input type="radio" name={`motivo-${login}`} className="radio" checked={motivo === "organizando"} onChange={() => setMotivo("organizando")} />
                      <span className="flex-1">Só organizando minhas pastas</span>
                      <span className="text-xs text-muted">sem carimbo</span>
                    </label>
                  </div>
                  {motivo && motivo !== "organizando" && (
                    <label className="block">
                      <span className="rotulo">{motivo === "outro" ? "Motivo *" : "Comentário (opcional)"}</span>
                      <textarea
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        maxLength={500}
                        rows={3}
                        required={motivo === "outro"}
                        className="field mt-1"
                        placeholder="Ex.: fez a entrevista técnica e não passou no teste."
                      />
                    </label>
                  )}
                </fieldset>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPergunta(undefined)} className="btn btn-ghost">
                  Voltar
                </button>
                <button type="button" disabled={pendente || !podeConfirmar} onClick={() => remover(true)} className="btn btn-primary">
                  {pendente ? <Pendente texto="Removendo" /> : "Remover"}
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
