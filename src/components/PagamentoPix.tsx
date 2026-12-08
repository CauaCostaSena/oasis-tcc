"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, QrCode, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { reais } from "@/lib/planos";
import { Pendente } from "./Carregando";

// Pix de mentira, só para a simulação: a chave é um UUID aleatório que não está registrado em banco nenhum,
// o QR Code é desenhado com módulos aleatórios (nenhum app consegue ler) e o "copia e cola" termina com um
// CRC inválido de propósito. Nada disso transfere dinheiro.

const VALIDADE_MIN = 30;
const N = 29; // módulos por lado, como um QR versão 3

/** Gerador pseudoaleatório com semente, para o desenho do QR não mudar a cada renderização. */
function sorteio(semente: string) {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Caminho SVG de um QR "falso": três quadrados de posição, linhas de tempo e o resto sorteado. */
function desenhoQr(semente: string) {
  const r = sorteio(semente);
  const quadrado = (x: number, y: number) => x < 8 && y < 8;
  const reservado = (x: number, y: number) => quadrado(x, y) || quadrado(N - 1 - x, y) || quadrado(x, N - 1 - y);
  let d = "";
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const tempo = (x === 6 || y === 6) && !reservado(x, y);
      if (reservado(x, y) ? false : tempo ? (x + y) % 2 === 0 : r() < 0.5) d += `M${x} ${y}h1v1h-1z`;
    }
  // os três "olhos" do QR (7x7 com borda, branco e miolo 3x3)
  for (const [x, y] of [[0, 0], [N - 7, 0], [0, N - 7]]) d += `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return d;
}

const campo = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;

function copiaECola(chave: string, centavos: number) {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave);
  return (
    campo("00", "01") + campo("01", "12") + campo("26", conta) + campo("52", "0000") + campo("53", "986") +
    campo("54", (centavos / 100).toFixed(2)) + campo("58", "BR") + campo("59", "OASIS SIMULACAO") + campo("60", "SALVADOR") +
    campo("62", campo("05", "SIMULACAO")) + "6304" + "0000" // CRC errado de propósito: nenhum banco aceita
  );
}

async function copiar(texto: string, oque: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(`${oque} copiad${oque.endsWith("a") ? "a" : "o"}.`);
  } catch {
    toast.error("Não deu para copiar. Selecione o texto e copie à mão.");
  }
}

export default function PagamentoPix({ valor, onPagar }: { valor: number; onPagar: () => Promise<void> }) {
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const [expira, setExpira] = useState(() => Date.now() + VALIDADE_MIN * 60_000);
  const [agora, setAgora] = useState(() => Date.now());
  const [fase, setFase] = useState<"aguardando" | "processando" | "pago">("aguardando");
  const qr = useMemo(() => desenhoQr(chave), [chave]);
  const codigo = useMemo(() => copiaECola(chave, valor), [chave, valor]);

  useEffect(() => {
    if (fase !== "aguardando") return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [fase]);

  const resta = Math.max(0, expira - agora);
  const expirou = resta === 0 && fase === "aguardando";
  const relogio = `${String(Math.floor(resta / 60000)).padStart(2, "0")}:${String(Math.floor(resta / 1000) % 60).padStart(2, "0")}`;

  const novo = () => {
    setChave(crypto.randomUUID());
    setExpira(Date.now() + VALIDADE_MIN * 60_000);
    setAgora(Date.now());
  };

  const confirmar = async () => {
    setFase("processando");
    try {
      await onPagar();
      setFase("pago");
    } catch (e) {
      setFase("aguardando");
      toast.error(e instanceof Error ? e.message : "Não foi possível confirmar o Pix.");
    }
  };

  return (
    <div className="pix grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
      <style>{PIX_CSS}</style>
      <div className="mx-auto w-56 sm:mx-0">
        <div className="pix-qr" data-fase={fase} data-expirou={expirou}>
          <svg viewBox={`-2 -2 ${N + 4} ${N + 4}`} role="img" aria-label="QR Code de exemplo (não é válido)" shapeRendering="crispEdges">
            <rect x="-2" y="-2" width={N + 4} height={N + 4} fill="#fff" />
            <path d={qr} fill="#0c1716" fillRule="evenodd" />
          </svg>
          {fase === "aguardando" && !expirou && <span className="pix-scan" aria-hidden />}
          {fase === "pago" && (
            <span className="pix-ok" aria-hidden>
              <Check size={40} strokeWidth={3} />
            </span>
          )}
          {expirou && (
            <button type="button" onClick={novo} className="pix-expirado">
              <RefreshCw size={18} /> Gerar novo Pix
            </button>
          )}
        </div>
        <p className="mt-2 text-center text-xs text-muted">QR de exemplo: nenhum banco consegue ler.</p>
      </div>

      <div className="min-w-0 space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Valor do Pix</p>
            <p className="num display text-3xl font-bold">{reais(valor)}</p>
          </div>
          <p className="pix-status text-sm" data-fase={expirou ? "expirou" : fase} role="status" aria-live="polite">
            {fase === "pago" ? "Pix recebido" : fase === "processando" ? "Confirmando" : expirou ? "Expirou" : (
              <>
                <span className="pix-ponto" aria-hidden /> Expira em <span className="num font-mono">{relogio}</span>
              </>
            )}
          </p>
        </div>

        <ol className="space-y-1 text-sm text-muted">
          <li>1. Abra o app do seu banco e escolha pagar com Pix.</li>
          <li>2. Leia o QR Code ou cole o código abaixo.</li>
          <li>3. Confira o recebedor (Oásis) e o valor, e confirme.</li>
        </ol>

        <div>
          <p className="text-sm font-medium">Chave aleatória</p>
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2">
            <code className="num min-w-0 flex-1 truncate font-mono text-sm">{chave}</code>
            <button type="button" onClick={() => copiar(chave, "Chave")} className="btn btn-ghost !min-h-9 !px-2" aria-label="Copiar chave">
              <Copy size={16} />
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium">Pix copia e cola</p>
          <div className="mt-1 flex items-start gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2">
            <code className="num min-w-0 flex-1 break-all font-mono text-xs leading-relaxed">{codigo}</code>
            <button type="button" onClick={() => copiar(codigo, "Código")} className="btn btn-ghost !min-h-9 !px-2" aria-label="Copiar código Pix">
              <Copy size={16} />
            </button>
          </div>
        </div>

        <button type="button" onClick={confirmar} disabled={fase !== "aguardando" || expirou} className="btn btn-primary w-full !min-h-11">
          {fase === "processando" ? <Pendente texto="Confirmando o Pix" /> : fase === "pago" ? <><Check size={18} /> Pix confirmado</> : <><QrCode size={18} /> Já paguei (simular confirmação)</>}
        </button>
        <p className="text-xs text-muted">Simulação: numa cobrança real o banco avisaria o Oásis sozinho e esta tela atualizaria na hora.</p>
      </div>
    </div>
  );
}

const PIX_CSS = `
.pix-qr{position:relative;overflow:hidden;border-radius:20px;padding:10px;background:#fff;
  box-shadow:0 0 0 1px rgb(45 212 191 / .35),0 18px 40px -22px rgb(45 212 191 / .55);transition:filter .4s,opacity .4s}
.pix-qr svg{display:block;width:100%;height:auto}
.pix-qr[data-expirou="true"] svg,.pix-qr[data-fase="pago"] svg{filter:blur(3px);opacity:.35}
.pix-scan{position:absolute;left:6%;right:6%;top:0;height:28%;pointer-events:none;
  background:linear-gradient(180deg,rgb(45 212 191 / 0),rgb(45 212 191 / .28) 85%,rgb(45 212 191 / .9));
  border-bottom:2px solid #2dd4bf;animation:pixScan 2.6s cubic-bezier(.45,0,.55,1) infinite alternate}
@keyframes pixScan{from{transform:translateY(-30%)}to{transform:translateY(290%)}}
.pix-ok{position:absolute;inset:0;display:grid;place-items:center;color:#fff}
.pix-ok::before{content:"";position:absolute;width:76px;height:76px;border-radius:50%;background:#0f9488;animation:pixPop .45s cubic-bezier(.3,1.5,.5,1) both}
.pix-ok svg{position:relative;animation:pixPop .45s .1s cubic-bezier(.3,1.5,.5,1) both}
@keyframes pixPop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
.pix-expirado{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;color:#0c1716;cursor:pointer}
.pix-status{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:var(--muted)}
.pix-status[data-fase="pago"]{color:var(--primary);font-weight:600}
.pix-status[data-fase="expirou"]{color:var(--danger);font-weight:600}
.pix-ponto{width:8px;height:8px;border-radius:50%;background:#2dd4bf;box-shadow:0 0 0 0 rgb(45 212 191 / .6);animation:pixPulso 1.6s infinite}
@keyframes pixPulso{70%{box-shadow:0 0 0 8px rgb(45 212 191 / 0)}100%{box-shadow:0 0 0 0 rgb(45 212 191 / 0)}}
@media (prefers-reduced-motion:reduce){.pix-scan,.pix-ponto,.pix-ok::before,.pix-ok svg{animation:none}}
`;
