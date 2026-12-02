"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, FolderInput, Lock, MoreHorizontal, Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { compartilharPasta, criarPasta, excluirPasta, moverFavorito, renomearPasta, type Compartilhar } from "@/app/actions/pastas";

// Cores do fundo de cada pasta, escolhidas pelo id para ficarem estáveis.
const CORES = [
  ["#0f766e", "#134e4a", "#2dd4bf"],
  ["#0e7490", "#164e63", "#67e8f9"],
  ["#4d7c0f", "#365314", "#bef264"],
  ["#b45309", "#78350f", "#fcd34d"],
  ["#6d28d9", "#3b0764", "#c4b5fd"],
];

/** Só o desenho da pasta: fundo colorido, "papéis" que sobem no hover e frente de vidro. */
export function PastaVisual({
  nome,
  total,
  papeis,
  cor = 0,
  aberta,
  acesso,
  children,
}: {
  nome: React.ReactNode;
  total: number;
  papeis: string[]; // até 3 logins mostrados como folhas
  cor?: number;
  aberta?: boolean;
  acesso?: string; // "Só você", "Compartilhada com 2"; vazio = todos da empresa
  children?: React.ReactNode; // link e botões, por cima do desenho
}) {
  const [c1, c2, c3] = CORES[cor % CORES.length];
  return (
    <div
      className="pasta"
      data-aberta={aberta ? "" : undefined}
      style={{ "--pc1": c1, "--pc2": c2, "--pc3": c3 } as React.CSSProperties}
    >
      <div className="pasta-fundo" />
      {papeis.slice(0, 3).map((login, i) => (
        <div key={login} className="pasta-papel" style={{ "--i": i } as React.CSSProperties}>
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[10px] text-white">
            {login[0].toUpperCase()}
          </span>
          <span className="truncate">@{login}</span>
        </div>
      ))}
      <div className="pasta-frente">
        <div className={`truncate font-semibold ${children ? "pr-12" : ""}`}>{nome}</div>
        <p className="flex min-w-0 items-center gap-1.5 font-mono text-xs text-muted">
          <span className="shrink-0">
            {total} {total === 1 ? "candidato" : "candidatos"}
          </span>
          {acesso && (
            <span className={`flex min-w-0 items-center gap-1 ${children ? "pr-12" : ""}`}>
              · <Lock size={11} className="shrink-0" aria-hidden /> <span className="truncate">{acesso}</span>
            </span>
          )}
        </p>
      </div>
      {children}
    </div>
  );
}

type Recrutador = { id: number; nome: string };
type P = { id: number; nome: string; total: number; papeis: string[]; todos: boolean; membros: number[]; admin: boolean; acesso: string };

/** "Todos da empresa", "Só eu" ou recrutadores escolhidos. Sem "name": quem usa lê o valor por onChange. */
export function EscolhaCompartilhar({
  recrutadores,
  inicial,
  onChange,
}: {
  recrutadores: Recrutador[]; // os outros recrutadores (sem quem está usando)
  inicial: Compartilhar;
  onChange: (c: Compartilhar) => void;
}) {
  const [modo, setModo] = useState<"todos" | "eu" | "escolher">(inicial.todos ? "todos" : inicial.membros.length ? "escolher" : "eu");
  const [membros, setMembros] = useState(inicial.membros);
  const avisar = (m: typeof modo, ids: number[]) => onChange({ todos: m === "todos", membros: m === "escolher" ? ids : [] });
  const opcoes = [
    ["todos", "Todos da empresa"],
    ["eu", "Só eu"],
    ["escolher", "Escolher recrutadores"],
  ] as const;

  return (
    <fieldset className="space-y-2 text-sm">
      <legend className="rotulo mb-1">Quem vê esta pasta</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map(([v, rotulo]) => (
          <label key={v} className="chip-opcao has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:text-primary">
            <input
              type="radio"
              className="sr-only"
              checked={modo === v}
              disabled={v === "escolher" && recrutadores.length === 0}
              onChange={() => {
                setModo(v);
                avisar(v, membros);
              }}
            />
            {rotulo}
          </label>
        ))}
      </div>
      {modo === "escolher" && (
        <ul className="grid gap-1 pt-1 sm:grid-cols-2">
          {recrutadores.map((r) => (
            <li key={r.id}>
              <label className="flex min-h-9 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--primary)]"
                  checked={membros.includes(r.id)}
                  onChange={(e) => {
                    const ids = e.target.checked ? [...membros, r.id] : membros.filter((x) => x !== r.id);
                    setMembros(ids);
                    avisar("escolher", ids);
                  }}
                />
                {r.nome}
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

/** Pop-up de compartilhamento de uma pasta (só para quem administra). */
function DialogoCompartilhar({ p, recrutadores, aoFechar }: { p: P; recrutadores: Recrutador[]; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [c, setC] = useState<Compartilhar>({ todos: p.todos, membros: p.membros });
  const [pendente, iniciar] = useTransition();
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} className="popup" aria-label={`Compartilhar a pasta ${p.nome}`} onClose={aoFechar}>
      <div className="space-y-4 p-6">
        <h2 className="text-lg font-bold">Compartilhar “{p.nome}”</h2>
        <EscolhaCompartilhar recrutadores={recrutadores} inicial={c} onChange={setC} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => ref.current?.close()} className="btn btn-ghost">
            Cancelar
          </button>
          <button
            type="button"
            disabled={pendente}
            onClick={() =>
              iniciar(async () => {
                const erro = await compartilharPasta(p.id, c);
                if (erro) return void toast.error(erro);
                toast.success("Compartilhamento atualizado.");
                ref.current?.close();
              })
            }
            className="btn btn-primary"
          >
            {pendente ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Pasta real: clicar abre; o menu "..." renomeia, compartilha ou exclui (só quem administra). */
export function Pasta({ p, aberta, recrutadores }: { p: P; aberta: boolean; recrutadores: Recrutador[] }) {
  const [menu, setMenu] = useState(false);
  const [editando, setEditando] = useState(false);
  const [compartilhando, setCompartilhando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [pendente, iniciar] = useTransition();
  const raiz = useRef<HTMLDivElement>(null);

  // Fecha o menu com Esc ou ao clicar fora.
  useEffect(() => {
    if (!menu) return;
    const fora = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !raiz.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("keydown", fora);
    document.addEventListener("pointerdown", fora);
    return () => {
      document.removeEventListener("keydown", fora);
      document.removeEventListener("pointerdown", fora);
    };
  }, [menu]);

  const executar = (acao: () => Promise<string | undefined>, ok: string) =>
    iniciar(async () => {
      const erro = await acao();
      if (erro) toast.error(erro);
      else toast.success(ok);
    });

  return (
    <PastaVisual
      cor={p.id}
      total={p.total}
      papeis={p.papeis}
      acesso={p.acesso}
      aberta={aberta || menu}
      nome={
        editando ? (
          <form
            className="relative z-20 flex gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const nome = String(new FormData(e.currentTarget).get("nome"));
              setEditando(false);
              if (nome.trim() !== p.nome) executar(() => renomearPasta(p.id, nome), "Pasta renomeada.");
            }}
          >
            <input name="nome" defaultValue={p.nome} maxLength={40} autoFocus required aria-label="Nome da pasta" className="field min-w-0 !py-1" />
            <button aria-label="Salvar nome" className="btn btn-primary btn-icone">
              <Check size={16} />
            </button>
          </form>
        ) : (
          p.nome
        )
      }
    >
      {!editando && (
        <Link
          href={aberta ? "/favoritos" : `/favoritos?pasta=${p.id}`}
          scroll={false}
          className="absolute inset-0 z-10 rounded-3xl"
          aria-label={`Abrir pasta ${p.nome}`}
        />
      )}
      {compartilhando && <DialogoCompartilhar p={p} recrutadores={recrutadores} aoFechar={() => setCompartilhando(false)} />}
      {p.admin && <div ref={raiz} className="absolute bottom-3 right-3 z-20">
        <button
          onClick={() => {
            setMenu((m) => !m);
            setConfirmar(false);
          }}
          disabled={pendente}
          aria-label={`Opções da pasta ${p.nome}`}
          aria-expanded={menu}
          aria-busy={pendente}
          className="btn btn-outline btn-icone"
        >
          {menu ? <X size={16} /> : <MoreHorizontal size={16} />}
        </button>
        <AnimatePresence>
          {menu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 8 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="flutuante absolute bottom-full right-0 mb-2 w-48 origin-bottom-right overflow-hidden p-1 text-sm"
            >
              <button
                onClick={() => {
                  setMenu(false);
                  setEditando(true);
                }}
                className="flex min-h-10 w-full items-center gap-2 rounded-[var(--r-controle)] px-3 hover:bg-primary-soft"
              >
                <Pencil size={14} /> Renomear
              </button>
              <button
                onClick={() => {
                  setMenu(false);
                  setCompartilhando(true);
                }}
                className="flex min-h-10 w-full items-center gap-2 rounded-[var(--r-controle)] px-3 hover:bg-primary-soft"
              >
                <UserPlus size={14} /> Compartilhar
              </button>
              {/* Mesmo padrão da comparação: o 1º clique pede confirmação no próprio botão. */}
              <button
                onClick={() => {
                  if (!confirmar) return setConfirmar(true);
                  setMenu(false);
                  executar(() => excluirPasta(p.id), "Pasta excluída com os portfólios dela. Os favoritos foram mantidos.");
                }}
                onBlur={() => setConfirmar(false)}
                className={`flex min-h-10 w-full items-center gap-2 rounded-[var(--r-controle)] px-3 text-danger hover:bg-danger-soft ${confirmar ? "bg-danger-soft" : ""}`}
              >
                <Trash2 size={14} /> {confirmar ? "Confirmar (apaga os portfólios)" : "Excluir pasta"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>}
    </PastaVisual>
  );
}

/** Bloco tracejado que abre o pop-up de criar pasta (nome + quem vê). */
export function NovaPasta({ recrutadores }: { recrutadores: Recrutador[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [c, setC] = useState<Compartilhar>({ todos: true, membros: [] });
  const [chave, setChave] = useState(0); // remonta o formulário limpo a cada abertura
  const [pendente, iniciar] = useTransition();

  return (
    <div className="pasta flex items-center justify-center rounded-3xl border-2 border-dashed border-border transition-colors hover:border-primary">
      <button
        onClick={() => {
          setC({ todos: true, membros: [] });
          setChave((k) => k + 1);
          ref.current?.showModal();
        }}
        className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-3xl text-sm font-semibold text-muted hover:text-primary"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Plus size={20} />
        </span>
        Nova pasta
      </button>
      <dialog ref={ref} className="popup" aria-label="Nova pasta">
        <form
          key={chave}
          className="space-y-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const nome = String(new FormData(e.currentTarget).get("nome"));
            iniciar(async () => {
              const erro = await criarPasta(nome, c);
              if (erro) return void toast.error(erro);
              toast.success(`Pasta "${nome.trim()}" criada.`);
              ref.current?.close();
            });
          }}
        >
          <h2 className="text-lg font-bold">Nova pasta</h2>
          <label className="block">
            <span className="rotulo">Nome</span>
            <input name="nome" maxLength={40} autoFocus required placeholder="Ex.: Candidatos Python" className="field mt-1" />
          </label>
          <EscolhaCompartilhar recrutadores={recrutadores} inicial={c} onChange={setC} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="btn btn-ghost">
              Cancelar
            </button>
            <button disabled={pendente} className="btn btn-primary">
              {pendente ? "Criando..." : "Criar pasta"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

/** Seletor "Mover para pasta" de um favorito. */
export function MoverPasta({
  login,
  pastaId,
  pastas,
}: {
  login: string;
  pastaId: number | null;
  pastas: { id: number; nome: string }[];
}) {
  const [pendente, iniciar] = useTransition();
  // Está numa pasta que este recrutador não vê: não deixa tirar de lá.
  if (pastaId !== null && !pastas.some((p) => p.id === pastaId)) {
    return (
      <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted">
        <Lock size={16} className="shrink-0" /> Numa pasta restrita
      </p>
    );
  }
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted">
      <FolderInput size={16} className="shrink-0" />
      <span className="sr-only">Pasta de @{login}</span>
      <select
        name="pasta"
        value={pastaId ?? ""}
        disabled={pendente}
        onChange={(e) => {
          const id = e.target.value ? Number(e.target.value) : null;
          iniciar(async () => {
            const erro = await moverFavorito(login, id);
            if (erro) toast.error(erro);
            else if (id) toast.success(`@${login} movido para "${pastas.find((p) => p.id === id)?.nome}".`);
            else toast.success(`@${login} retirado da pasta.`);
          });
        }}
        className="field !py-1.5"
      >
        <option value="">Sem pasta</option>
        {pastas.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
