"use client";

import { useRef, useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { alternarMarca, criarAtributo, excluirAtributo } from "@/app/actions/atributos";

type Atributo = { id: number; nome: string; marcados: string[] };

/** Minilista do recrutador: atributos que ele definiu x candidatos da comparação, com um check por célula. */
export default function ComparacaoManual({ atributos, candidatos }: { atributos: Atributo[]; candidatos: { login: string; nome: string }[] }) {
  // Estado local para o check responder na hora; o servidor confirma em seguida.
  const [marcas, setMarcas] = useState(() => new Set(atributos.flatMap((a) => a.marcados.map((l) => `${a.id}:${l}`))));
  const [pendente, iniciar] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const alternar = (id: number, login: string, marcado: boolean) => {
    const chave = `${id}:${login}`;
    setMarcas((m) => {
      const n = new Set(m);
      if (marcado) n.add(chave);
      else n.delete(chave);
      return n;
    });
    iniciar(async () => {
      const erro = await alternarMarca(id, login, marcado);
      if (!erro) return;
      toast.error(erro);
      setMarcas((m) => {
        const n = new Set(m);
        if (marcado) n.delete(chave);
        else n.add(chave);
        return n;
      });
    });
  };

  return (
    <section>
      <h2 className="text-xl font-bold">Comparação manual</h2>
      <p className="subtitulo mt-1">Seus atributos (só você vê). Marque o que cada candidato atende.</p>
      <div className="card mt-4 overflow-x-auto">
        {atributos.length === 0 ? (
          <p className="p-5 text-sm text-muted">Crie seu primeiro atributo abaixo, por exemplo “Sabe Docker” ou “Inglês fluente”.</p>
        ) : (
          <table className="w-full min-w-[28rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="p-3 font-medium text-muted">Atributo</th>
                {candidatos.map((c, i) => (
                  <th key={c.login} className="p-3 text-center font-semibold">
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: `var(--serie-${i + 1})` }} aria-hidden />
                    {c.nome}
                  </th>
                ))}
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {atributos.map((a) => (
                <tr key={a.id} className="border-b border-border">
                  <th className="p-3 text-left font-normal">{a.nome}</th>
                  {candidatos.map((c) => (
                    <td key={c.login} className="p-1 text-center">
                      <label className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--r-controle)] hover:bg-primary-soft">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-[var(--primary)]"
                          checked={marcas.has(`${a.id}:${c.login}`)}
                          onChange={(e) => alternar(a.id, c.login, e.target.checked)}
                          aria-label={`${c.nome}: ${a.nome}`}
                        />
                      </label>
                    </td>
                  ))}
                  <td className="pr-2 text-right">
                    <button
                      onClick={() =>
                        iniciar(async () => {
                          const erro = await excluirAtributo(a.id);
                          if (erro) toast.error(erro);
                          else toast.success(`Atributo “${a.nome}” excluído.`);
                        })
                      }
                      aria-label={`Excluir atributo ${a.nome}`}
                      className="btn btn-ghost btn-icone !h-8 !min-h-8 !w-8 hover:!bg-danger-soft hover:!text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th className="p-3 text-left font-medium text-muted">Atende</th>
                {candidatos.map((c) => (
                  <td key={c.login} className="num p-3 text-center font-mono font-semibold">
                    {atributos.filter((a) => marcas.has(`${a.id}:${c.login}`)).length} de {atributos.length}
                  </td>
                ))}
                <td />
              </tr>
            </tfoot>
          </table>
        )}
        <form
          ref={form}
          className="flex flex-wrap gap-2 border-t border-border p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const nome = String(new FormData(e.currentTarget).get("nome"));
            iniciar(async () => {
              const erro = await criarAtributo(nome);
              if (erro) return void toast.error(erro);
              toast.success("Atributo criado.");
              form.current?.reset();
            });
          }}
        >
          {/* Se for enviado antes do JS carregar, vira GET na mesma página: estes campos mantêm os candidatos. */}
          {candidatos.map((c) => (
            <input key={c.login} type="hidden" name="c" value={c.login} />
          ))}
          <input name="nome" required maxLength={60} placeholder="Novo atributo (ex.: Sabe Docker)" aria-label="Nome do novo atributo" className="field !w-64" />
          <button disabled={pendente} className="btn btn-outline">
            <Plus size={16} /> Adicionar atributo
          </button>
        </form>
      </div>
    </section>
  );
}
