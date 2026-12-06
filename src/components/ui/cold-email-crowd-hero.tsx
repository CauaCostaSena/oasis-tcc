"use client";

/* eslint-disable @typescript-eslint/no-explicit-any -- componente de terceiros: o laço de animação mexe em objetos soltos */

/* Abertura da landing (base: componente "cold email crowd hero" pedido pelo usuário).
   Uma multidão passa, um sinal do GitHub aparece sobre uma pessoa, o recrutador escreve a primeira linha,
   o contato voa num arco e a resposta volta. Visual igual ao original: sempre claro.
   Mudanças: textos e dados do Oásis, logo do Oásis, desenhos (Open Peeps, CC0) servidos de public/landing/pessoas,
   fontes pelo next/font (page.tsx), menu ligado a login, cadastro e planos, e posições que se ajustam ao celular. */
import Link from "next/link";
import { useEffect, useRef } from "react";
import { animate, stagger } from "motion";
import { X } from "lucide-react";
import { MarcaOasis } from "@/components/Logo";
import Planos from "@/components/Planos";

const PEEPS = Array.from({ length: 20 }, (_, i) => `/landing/pessoas/${String(i + 1).padStart(2, "0")}.svg`);

export type Reach = { tag: string; tc: "caution" | "route" | "plain"; signal: string; lab: string; line: string; rtag: string; rc: "caution" | "route" | "plain"; reply: string };

// Sinais que o Oásis tira do GitHub e respostas com os resultados que o site registra (lib/visibilidade.ts).
const DEFAULT_DATA: Reach[] = [
  { tag: "Disponível", tc: "route", signal: "Marcou “disponível para contratação”", lab: "Contato · E-mail", line: "Vi seus projetos em Go e queria conversar —", rtag: "Entrevista marcada", rc: "route", reply: "Pode ser quinta às 14h?" },
  { tag: "Linguagem", tc: "caution", signal: "340 commits em Rust no último ano", lab: "Contato · LinkedIn", line: "Seu trabalho no parser em Rust chamou atenção —", rtag: "Em conversa", rc: "plain", reply: "Legal! Qual é o modelo da vaga?" },
  { tag: "Projeto", tc: "caution", signal: "Mantém uma biblioteca com 2,1 mil estrelas", lab: "Contato · E-mail", line: "Usamos sua biblioteca aqui no time —", rtag: "Em conversa", rc: "plain", reply: "Que bom! Me manda a descrição." },
  { tag: "Local", tc: "route", signal: "Mora em Salvador · TypeScript", lab: "Contato · Telefone", line: "Temos uma vaga híbrida em Salvador —", rtag: "Recusou", rc: "caution", reply: "Obrigado, mas estou bem onde estou." },
];

const CSS = `
.rch{--base:#f5f9f4;--c1:#b5d98c;--c2:#8cc5a6;--c3:#c6e4f1;--c4:#eef5e2;--ac:46,125,91;--route2:#256b4c;--tint:#e6f1eb;--rline:#cfe4d8;--route:rgb(var(--ac));--panel:#fff;--ink:#37352f;--ink2:#504e49;--muted:#6b6a65;--by:444px;--top:540px;--sans:var(--font-inter),ui-sans-serif,system-ui,sans-serif;--mono:var(--font-jb),ui-monospace,monospace;--serif:var(--font-serif),ui-serif,Georgia,serif}
.rch,.rch *{box-sizing:border-box}
.rch{position:relative;width:100%;height:100vh;min-height:900px;overflow:hidden;background:var(--base);color:var(--ink);font-family:var(--sans);-webkit-font-smoothing:antialiased;color-scheme:light}
.rch a{color:inherit;text-decoration:none}
.rch .bg{position:absolute;inset:0;overflow:hidden;background:var(--base)}
/* Manchas já desfocadas pelo próprio degradê: filter:blur(80px) em áreas desse tamanho, se mexendo, derrubava o FPS. */
.rch .bg i{position:absolute;border-radius:50%;opacity:.3;will-change:transform}
.rch .b1{left:-24%;top:38%;width:78%;height:104%;background:radial-gradient(closest-side,var(--c1),transparent);animation:rch-d1 24s ease-in-out infinite alternate}
.rch .b2{left:14%;top:48%;width:74%;height:96%;background:radial-gradient(closest-side,var(--c2),transparent);animation:rch-d2 28s ease-in-out infinite alternate}
.rch .b3{right:-26%;top:32%;width:76%;height:108%;background:radial-gradient(closest-side,var(--c3),transparent);animation:rch-d3 26s ease-in-out infinite alternate}
.rch .b4{left:46%;top:46%;width:38%;height:48%;background:radial-gradient(closest-side,var(--c4),transparent);animation:rch-d2 20s ease-in-out infinite alternate-reverse}
.rch .dome{position:absolute;left:-28%;right:-28%;top:-52%;height:112%;border-radius:50%;background:radial-gradient(closest-side,#fff 64%,rgba(255,255,255,.86) 78%,rgba(255,255,255,0) 100%)}
.rch .grain{position:absolute;inset:0;width:100%;height:100%;opacity:.06}
@keyframes rch-d1{to{transform:translate(9%,-7%) scale(1.08)}}
@keyframes rch-d2{to{transform:translate(-8%,-5%) scale(1.1)}}
@keyframes rch-d3{to{transform:translate(-7%,6%) scale(1.06)}}
.rch .fx{position:absolute;z-index:3;left:0;top:0;width:100%;height:100%;pointer-events:none}
.rch .nav{position:absolute;z-index:10;top:0;left:0;right:0;height:72px}
.rch .nav .in{max-width:1240px;height:100%;margin:0 auto;padding:0 24px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.rch .brand{display:inline-flex;align-items:center;gap:8px;font-size:21px;font-weight:700;letter-spacing:-.02em}
.rch .brand span{width:30px;height:30px;border-radius:9px;background:var(--route);color:#fff;display:grid;place-items:center}
.rch .links{display:flex;gap:34px;font-size:14.5px;color:var(--ink2)}
.rch .links a,.rch .links button{opacity:.8;transition:opacity .2s;background:none;border:0;font:inherit;color:inherit;cursor:pointer}
.rch .links a:hover,.rch .links button:hover{opacity:1}
.rch .acts{display:flex;align-items:center;gap:6px}
.rch .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 16px;border-radius:10px;border:1px solid rgba(55,53,47,.1);background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:var(--ink);font:500 14.5px var(--sans);cursor:pointer;transition:background .2s,transform .35s cubic-bezier(.3,1.6,.5,1),box-shadow .3s}
.rch .btn:hover{background:#fff}
.rch .btn:focus-visible,.rch .links button:focus-visible,.rch .brand:focus-visible{outline:2px solid var(--route);outline-offset:2px}
.rch .btn.ghost{border-color:transparent;background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}
.rch .btn.pri{border-color:transparent;background:var(--route);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 10px 24px -10px rgba(var(--ac),.75)}
.rch .btn.pri:hover{background:var(--route2);transform:translateY(-1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 16px 30px -10px rgba(var(--ac),.8)}
.rch .hero{position:absolute;z-index:6;left:0;right:0;top:92px;text-align:center;padding:0 20px}
.rch .kick{display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--ink2)}
.rch .kick i{width:6px;height:6px;border-radius:50%;background:var(--route);box-shadow:0 0 0 4px rgba(var(--ac),.16)}
.rch h1{margin:18px 0 0;font-family:var(--serif);font-size:88px;line-height:1.05;letter-spacing:-2.6px;font-weight:400}
.rch h1 .w{display:inline-block}
.rch h1 em{font-style:italic;color:var(--route)}
.rch .ph{position:relative;white-space:nowrap}
.rch .ph::after{content:"";position:absolute;z-index:-1;left:-.04em;right:-.04em;bottom:.09em;height:.3em;border-radius:.08em;background:var(--rline);transform:scaleX(0);transform-origin:0 50%;opacity:0}
.rch .ph.hit::after{animation:rch-mark 1.8s cubic-bezier(.5,0,.2,1)}
.rch .ph.lit::after{transform:none;opacity:1}
@keyframes rch-mark{0%{transform:scaleX(0);opacity:1}28%{transform:scaleX(1);opacity:1}76%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.rch .lead{max-width:900px;margin:22px auto 0;font-size:18px;line-height:1.6;color:var(--muted)}
.rch .ctas{display:flex;justify-content:center;gap:10px;margin-top:26px}
.rch .ctas .btn{height:48px;padding:0 22px;border-radius:12px;font-size:15.5px;font-weight:600}
.rch .beacon{position:absolute;z-index:5;left:50%;top:calc(var(--by) - 30px);width:60px;height:60px;margin-left:-30px}
.rch .btile{width:100%;height:100%;border-radius:18px;background:var(--route);color:#fff;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 0 6px rgba(255,255,255,.6),0 0 0 7px rgba(var(--ac),.16),0 18px 34px -12px rgba(var(--ac),.75)}
.rch .compose{position:absolute;z-index:5;left:50%;top:calc(var(--by) + 44px);pointer-events:none}
.rch .cen{position:absolute;left:0;top:0;transform:translateX(-50%);width:max-content}
.rch .cbox{display:flex;align-items:center;gap:8px;height:30px;padding:0 13px 0 5px;border-radius:999px;background:rgba(255,255,255,.92);border:1px solid rgba(55,53,47,.08);box-shadow:0 14px 30px -14px rgba(30,40,35,.4);font-size:13px;white-space:nowrap;transform:scale(0);transform-origin:50% 0}
.rch .cbox .lab{height:20px;padding:0 8px;border-radius:999px;background:var(--tint);color:var(--route2);font:500 11px/20px var(--mono)}
.rch .caret{width:1.5px;height:14px;margin-left:-6px;background:var(--route);animation:rch-blink 1s steps(1) infinite}
@keyframes rch-blink{50%{opacity:0}}
.rch .crowd{position:absolute;z-index:2;left:0;right:0;top:var(--top);height:360px;pointer-events:none}
.rch .pw{position:absolute;left:0}
.rch .pe{width:100%;height:100%;will-change:transform;transform-origin:50% 88%}
.rch .hp{position:relative;width:100%;height:100%}
.rch .pw img{display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%;transition:filter .45s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.rch .ok{position:absolute;left:64%;top:8%;width:24px;height:24px;border-radius:50%;background:var(--route);box-shadow:0 0 0 2.5px #fff,0 6px 12px -4px rgba(var(--ac),.6);display:grid;place-items:center;transform:scale(0);transition:transform .45s cubic-bezier(.3,1.7,.5,1)}
.rch .ok svg{width:13px;height:13px}
.rch .pw.done .ok{transform:scale(1)}
.rch .tip{position:absolute;z-index:4;left:0;top:0;pointer-events:none;will-change:transform}
.rch .tip .cen{top:auto;bottom:0}
.rch .tbox{position:relative;display:flex;align-items:center;gap:8px;height:36px;padding:0 13px 0 7px;border-radius:12px;background:var(--panel);border:1px solid rgba(55,53,47,.08);box-shadow:0 18px 40px -16px rgba(30,40,35,.42),0 2px 6px -2px rgba(30,40,35,.12);font-size:13px;font-weight:600;white-space:nowrap;transform:scale(0);transform-origin:50% 100%}
.rch .tbox::after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;margin-left:-5px;background:var(--panel);border-right:1px solid rgba(55,53,47,.08);border-bottom:1px solid rgba(55,53,47,.08);transform:rotate(45deg)}
.rch .tbox.reply{font-weight:500}
.rch .tg{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:6px;font-size:12px;font-weight:500}
.rch .tg.caution{color:#7a5a12;background:#fbf3db}
.rch .tg.route{color:rgb(28,107,58);background:rgb(219,237,219)}
.rch .tg.plain{color:rgb(75,74,71);background:rgb(239,239,237)}
.rch .rodape{position:absolute;z-index:7;left:0;right:0;bottom:12px;text-align:center;font-size:12px;color:var(--ink2);padding:0 12px}
.rch .rodape span{display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.86);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 4px 14px -6px rgba(30,40,35,.3)}
@media (max-width:1100px){.rch{--by:500px;--top:600px;min-height:960px}.rch h1{font-size:64px;letter-spacing:-1.8px}.rch .links{gap:22px}}
@media (max-width:640px){
  .rch{--by:586px;--top:676px;height:1040px;min-height:0}
  .rch .nav .in{padding:0 14px}.rch .links{display:none}.rch .brand{font-size:19px}.rch .acts .btn{padding:0 11px;font-size:14px}
  .rch .hero{top:84px}.rch h1{font-size:44px;letter-spacing:-1px;margin-top:14px}
  .rch .lead{font-size:15.5px;margin-top:16px}
  .rch .ctas{flex-direction:column;align-items:center;margin-top:20px}.rch .ctas .btn{width:min(100%,320px)}
  .rch .cbox,.rch .tbox{font-size:12px}
}
@media (prefers-reduced-motion:reduce){.rch *{animation:none!important;transition:none!important}}
`;

export interface ColdEmailCrowdHeroProps {
  brand?: string;
  data?: Reach[];
  className?: string;
}

export function ColdEmailCrowdHero({ brand = "Oásis", data = DEFAULT_DATA, className = "" }: ColdEmailCrowdHeroProps) {
  const ref = useRef<HTMLDivElement>(null);
  const planos = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    const frozen = !!navigator.webdriver || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const A: typeof animate | null = frozen ? null : animate;
    let seed = frozen ? 11 : (Math.random() * 1e9) | 0;
    const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

    const fx = $(".fx") as HTMLCanvasElement, g = fx.getContext("2d")!, dpr = Math.min(devicePixelRatio || 1, 1.5);
    let left = 0;
    let W = root.clientWidth, H = root.clientHeight;
    /* Altura do farol e da multidão vêm do CSS (--by, --top), que muda no celular; k encolhe as pessoas em telas estreitas. */
    let BY = 444, TOP = 540, k = 1;
    const BH = 360;
    const size = () => {
      W = root.clientWidth; H = root.clientHeight; left = root.getBoundingClientRect().left; fx.width = W * dpr; fx.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cs = getComputedStyle(root); BY = parseFloat(cs.getPropertyValue("--by")) || 444; TOP = parseFloat(cs.getPropertyValue("--top")) || 540; k = Math.max(0.55, Math.min(1, W / 1100));
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(root);

    /* the accent comes from the theme, so the beams match the background */
    const AC = getComputedStyle(root).getPropertyValue("--ac").trim() || "46,125,91", COL = `rgb(${AC})`, al = (o: number) => `rgba(${AC},${o})`;

    /* the crowd: people nobody has a reason to email stay faded; farther away = lighter */
    const crowd = $(".crowd"), P: any[] = [];
    crowd.innerHTML = "";
    const fade = (p: any) => `blur(${Math.max(0, (74 - p.t) * 0.045).toFixed(2)}px) contrast(${(0.36 + 0.3 * p.depth).toFixed(2)}) brightness(${(1 / (0.68 + 0.15 * p.depth)).toFixed(2)})`;
    function place(p: any, anywhere: boolean) {
      p.t = 31 + rnd() * 54; p.depth = (p.t - 31) / 54; p.w = (146 + (p.t - 31.8) * 2.62) * k; p.h = p.w * 1.35;
      p.dir = rnd() < 0.5 ? 1 : -1; p.speed = 108 / (12 + rnd() * 26); p.x = anywhere ? -4 + rnd() * 108 : p.dir > 0 ? -10 : 110;
      p.v = 1; p.state = "walk"; p.reached = false; p.ph = rnd() * 6.283; p.f = 1.5 + p.speed * 0.22; p.bob = 0; p.px = (p.x / 100) * W;
      p.el.className = "pw"; p.el.style.cssText = `top:${p.t.toFixed(2)}%;width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px;z-index:${p.t | 0}`;
      p.img.src = PEEPS[(rnd() * PEEPS.length) | 0]; p.img.style.filter = fade(p); p.img.style.transform = `scaleX(${p.dir})`;
    }
    for (let i = 0; i < 42; i++) {
      const el = document.createElement("div");
      el.innerHTML = '<div class="pe"><div class="hp"><img alt="" draggable="false" decoding="async"><i class="ok"><svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></div></div>';
      crowd.appendChild(el);
      const p = { el, pe: el.firstChild as HTMLElement, hp: el.firstChild!.firstChild as HTMLElement, img: el.querySelector("img")! };
      place(p, true); P.push(p);
    }
    const head = (p: any) => [p.px, TOP + (BH * p.t) / 100 - p.h / 2 + p.h * 0.3 + p.bob];

    /* three reaches can be in the air at once */
    const S: any[] = [0, 1, 2].map(() => {
      const tip = document.createElement("div"); tip.className = "tip"; tip.innerHTML = '<div class="cen"><div class="tbox"></div></div>'; root.appendChild(tip);
      return { tip, box: tip.querySelector(".tbox"), p: null };
    });
    const btile = $(".btile"), cbox = $(".cbox"), clab = $(".cbox .lab"), ctxt = $(".cbox .txt");
    let comp: any = null;
    const pop = (el: HTMLElement, on: boolean) => {
      if (A) A(el, { scale: on ? [0, 1] : [1, 0], opacity: on ? [0, 1] : [1, 0] }, on ? { type: "spring", stiffness: 420, damping: 22 } : { duration: 0.2 });
      else { el.style.transform = `scale(${on ? 1 : 0})`; el.style.opacity = on ? "1" : "0"; }
    };
    /* textContent (não innerHTML): os textos vêm de `data`, que pode vir de fora */
    const fill = (box: HTMLElement, cls: string, tag: string, text: string) => {
      const t = document.createElement("span"); t.className = `tg ${cls}`; t.textContent = tag; box.replaceChildren(t, document.createTextNode(text));
      const s = S.find((s) => s.box === box); if (s) s.bw = 0;
    };
    const flip = (s: any) => {
      const d = s.d, set = () => { s.box.className = "tbox reply"; fill(s.box, d.rc, d.rtag, `“${d.reply}”`); };
      if (A) A(s.box, { rotateX: [0, 90] }, { duration: 0.14, ease: "easeIn" }).then(() => { set(); A(s.box, { rotateX: [-90, 0] }, { type: "spring", stiffness: 480, damping: 20 }); });
      else set();
    };
    const hop = (p: any) => { if (A) A(p.hp, { y: [0, -26, 0], scale: [1, 1.06, 1] }, { duration: 0.6, ease: [0.3, 0, 0.3, 1] }); };
    const bump = (n: number) => { if (A) A(btile, { scale: [1, n, 1] }, { duration: 0.45, ease: [0.3, 0, 0.2, 1] }); };
    const hit = (c: string) => { if (frozen) return; const e = $("." + c); e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); };

    let side = 1, di = 0, nextAt = 0.6;
    function pick() {
      const act = S.filter((s) => s.p).map((s) => s.p.px), cx = W / 2;
      const ok = (p: any) => {
        if (p.state !== "walk" || p.reached || p.t < 47) return false;
        const f = p.px + ((p.dir * p.speed) / 100) * W * 2.4;
        return p.px > W * 0.13 && p.px < W * 0.87 && f > W * 0.1 && f < W * 0.9 && Math.abs(p.px - cx) > 120 * k && act.every((a) => Math.abs(a - p.px) > 400 * k);
      };
      let c = P.filter(ok); const pref = c.filter((p) => (p.px - cx) * side > 0); if (pref.length) c = pref;
      if (!c.length) return null; side = -side; return c[(rnd() * c.length) | 0];
    }
    function start(now: number) {
      const s = S.find((s) => !s.p); if (!s) { nextAt = now + 0.2; return; }
      const p = pick(); if (!p) { nextAt = now + 0.3; return; }
      s.p = p; s.d = data[di++ % data.length]; s.t0 = now; s.st = 0; s.ly = 0; nextAt = now + 2.4;
      p.state = "locked"; p.el.style.zIndex = 200; p.img.style.filter = "none"; p.img.style.transform = `scaleX(${p.dir}) scale(1.07)`;
    }
    const envelope = (x: number, y: number, rot: number, sc: number) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.setLineDash([]); g.lineJoin = "round";
      /* halo em vez de shadowBlur, que é caro no canvas */
      g.globalAlpha = 0.18; g.fillStyle = COL; g.beginPath(); g.roundRect(-20, -15.5, 40, 31, 9); g.fill();
      g.globalAlpha = 1; g.fillStyle = "#fff"; g.strokeStyle = COL; g.lineWidth = 2;
      g.beginPath(); g.roundRect(-15, -10.5, 30, 21, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-12.5, -7.5); g.lineTo(0, 2.5); g.lineTo(12.5, -7.5); g.stroke(); g.restore();
    };

    function drawReach(s: any, a: number, now: number, hx: number, hy: number) {
      const p = s.p, P0 = [W / 2, BY], P1 = [(P0[0] + hx) / 2, Math.min(BY, hy) - (26 + Math.abs(hx - P0[0]) * 0.07)];
      const B = (u: number) => { const v = 1 - u; return [v * v * P0[0] + 2 * v * u * P1[0] + u * u * hx, v * v * P0[1] + 2 * v * u * P1[1] + u * u * hy]; };
      const seg = (u0: number, u1: number, n: number) => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = B(u0 + ((u1 - u0) * i) / n); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke(); };
      g.strokeStyle = COL; g.lineCap = "round";
      if (a < 3.75) { /* target ring locks onto the head */
        const R = p.w * 0.27, kk = Math.min(1, a / 0.5), e = 1 - Math.pow(1 - kk, 3);
        g.save(); g.translate(hx, hy); g.rotate(now * 1.2); g.globalAlpha = 0.9 * kk; g.lineWidth = 2; g.setLineDash([R * 0.5, R * 0.285]); g.beginPath(); g.arc(0, 0, R * (2.2 - 1.2 * e), 0, 6.2832); g.stroke(); g.restore();
      }
      if (a < 6.2) { /* the thread: dashed while aiming, solid while the reply comes back */
        g.save(); g.lineWidth = 1.2;
        if (a < 3.75) { g.globalAlpha = 0.55; g.setLineDash([3, 6]); g.lineDashOffset = -now * 24; seg(0, Math.min(1, a / 0.6), 28); }
        else { g.globalAlpha = 0.35 * Math.min(1, (6.2 - a) / 0.4); seg(0, 1, 28); }
        g.restore();
      }
      if (a >= 2.9 && a < 3.75) { /* the email is thrown along the arc */
        const u = ease((a - 2.9) / 0.85); g.save();
        for (let i = 0; i < 14; i++) { const u1 = u - (0.46 * i) / 14, u0 = u - (0.46 * (i + 1)) / 14; if (u1 <= 0) break; const f = 1 - i / 14; g.globalAlpha = f * 0.22; g.lineWidth = 16 * f; seg(Math.max(0, u0), u1, 3); g.globalAlpha = f * 0.95; g.lineWidth = 6 * f + 1; seg(Math.max(0, u0), u1, 3); }
        g.restore(); const q = B(u), q2 = B(Math.min(1, u + 0.02)), dx = q2[0] - q[0];
        envelope(q[0], q[1], Math.atan2(q2[1] - q[1], Math.abs(dx) || 1e-6) * (dx >= 0 ? 1 : -1) * 0.6, Math.min(1, (a - 2.9) / 0.15));
      }
      if (a >= 3.75 && a < 4.4) { /* it lands */
        const kk = (a - 3.75) / 0.65, e = 1 - Math.pow(1 - kk, 3); g.save(); g.globalAlpha = 1 - kk; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy, p.w * 0.2 + e * p.w * 0.32, 0, 6.2832); g.stroke(); g.lineWidth = 2;
        for (let i = 0; i < 10; i++) { const an = (i / 10) * 6.2832 + s.t0, r0 = p.w * 0.3 + e * p.w * 0.22, r1 = r0 + 12 * (1 - kk); g.beginPath(); g.moveTo(hx + Math.cos(an) * r0, hy + Math.sin(an) * r0); g.lineTo(hx + Math.cos(an) * r1, hy + Math.sin(an) * r1); g.stroke(); }
        g.restore();
      }
      if (a >= 5.3 && a < 6) { /* the reply travels back to the inbox */
        const u = 1 - ease((a - 5.3) / 0.7); g.save();
        for (let i = 0; i < 8; i++) { const u0 = u + (0.22 * i) / 8, u1 = u + (0.22 * (i + 1)) / 8; if (u0 >= 1) break; g.globalAlpha = (1 - i / 8) * 0.7; g.lineWidth = 3 * (1 - i / 10); seg(u0, Math.min(1, u1), 3); }
        const q = B(u); g.globalAlpha = 0.25; g.fillStyle = COL; g.beginPath(); g.arc(q[0], q[1], 12, 0, 6.2832); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(q[0], q[1], 6, 0, 6.2832); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 6.2832); g.fill(); g.restore();
      }
    }

    let mx = 0, tmx = 0;
    const onMove = (e: PointerEvent) => { tmx = (e.clientX - left) / W - 0.5; };
    addEventListener("pointermove", onMove);
    function tick(now: number, dt: number, draw: boolean) {
      mx += (tmx - mx) * Math.min(1, dt * 4);
      for (const p of P) {
        const tv = p.state === "walk" ? 1 : p.state === "locked" ? 0.45 : 0; p.v += (tv - p.v) * Math.min(1, dt * 5);
        p.x += p.dir * p.speed * p.v * dt; if ((p.x > 111 || p.x < -11) && p.state === "walk") place(p, false);
        const s = Math.sin(now * Math.PI * p.f + p.ph); p.bob = -Math.abs(s) * (1.5 + 2.5 * p.depth) * p.v; p.px = (p.x / 100) * W - mx * p.depth * W * 0.02;
        if (draw) p.pe.style.transform = `translate3d(${(p.px - p.w / 2).toFixed(1)}px,${(-p.h / 2 + p.bob).toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(2)}deg)`;
      }
      if (now >= nextAt) start(now);
      if (draw) g.clearRect(0, 0, W, H);
      for (const s of S) {
        if (!s.p) continue; const a = now - s.t0, p = s.p, d = s.d;
        if (s.st < 1 && a >= 0.9) { s.st = 1; s.box.className = "tbox"; fill(s.box, d.tc, d.tag, d.signal); pop(s.box, true); }
        if (s.st < 2 && a >= 1.8) { s.st = 2; comp = { d, t0: now, n: -1 }; clab.textContent = d.lab; ctxt.textContent = ""; pop(cbox, true); }
        if (s.st < 3 && a >= 2.9) { s.st = 3; if (comp && comp.d === d) { pop(cbox, false); comp = null; } bump(1.16); hit("p1"); } /* the first highlight lights up as the contact is sent */
        if (s.st < 4 && a >= 3.75) { s.st = 4; p.state = "read"; p.reached = true; p.img.style.filter = `drop-shadow(0 0 14px ${al(0.6)})`; hop(p); }
        if (s.st < 5 && a >= 4.45) { s.st = 5; flip(s); hit("p2"); } /* the second one lights up as the reply arrives */
        if (s.st < 6 && a >= 6) { s.st = 6; bump(1.1); p.el.classList.add("done"); }
        if (s.st < 7 && a >= 6.7) { s.st = 7; pop(s.box, false); p.state = "walk"; p.el.style.zIndex = p.t | 0; p.img.style.transform = `scaleX(${p.dir})`; p.img.style.filter = `drop-shadow(0 0 8px ${al(0.45)})`; }
        if (a >= 7.1) { s.p = null; continue; }
        if (draw) {
          const [hx, hy] = head(p); s.hx = hx; s.ty = hy - p.h * 0.21 - 14;
          let lift = 0; for (const o of S) if (o !== s && o.p && o.t0 < s.t0 && Math.abs(o.hx - hx) < 350 && Math.abs(o.ty - s.ty) < 46) lift = -46; /* two bubbles never sit on each other */
          s.ly += (lift - s.ly) * Math.min(1, dt * 8);
          if (!s.bw) s.bw = s.box.offsetWidth / 2 + 8; /* medir a cada quadro forçava o navegador a recalcular a página */
          const bw = s.bw, tx = Math.min(Math.max(hx, bw), W - bw); /* balão nunca sai da tela (celular) */
          s.tip.style.transform = `translate(${tx.toFixed(1)}px,${(s.ty + s.ly).toFixed(1)}px)`; drawReach(s, a, now, hx, hy);
        }
      }
      if (comp) { const L = comp.d.line, n = Math.ceil(Math.min(1, (now - comp.t0) / 0.8) * L.length); if (n !== comp.n) { comp.n = n; ctxt.textContent = L.slice(0, n); } }
    }

    let raf = 0, io: IntersectionObserver | undefined;
    if (frozen) { /* screenshots and reduced motion: run until an email is in the air, then hold that frame */
      let i = 0; for (; i < 1500; i++) { tick(i / 60, 1 / 60, false); if (i > 420 && S.filter((s) => s.p).length > 1 && S.some((s) => s.p && i / 60 - s.t0 > 3.32 && i / 60 - s.t0 < 3.4)) break; }
      tick(i / 60, 0, true); $(".p1").classList.add("lit");
    } else {
      animate(root.querySelectorAll("h1 .w"), { opacity: [0, 1], y: [28, 0], filter: ["blur(10px)", "blur(0px)"] }, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.08) });
      animate(root.querySelectorAll(".kick,.lead,.ctas"), { opacity: [0, 1], y: [16, 0] }, { duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: stagger(0.1, { startDelay: 0.25 }) });
      animate(btile, { scale: [0, 1] }, { type: "spring", stiffness: 300, damping: 16, delay: 0.6 });
      animate(crowd, { opacity: [0, 1] }, { duration: 0.9 });
      /* frames can come slowly in a busy tab: let the clock catch up so the loop stays in real time */
      let last = performance.now(), now = 0, visivel = true;
      const loop = (ms: number) => { if (!visivel) { raf = 0; return; } const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)); last = ms; now += dt; tick(now, dt, true); raf = requestAnimationFrame(loop); };
      /* fora da tela (rolou para os diferenciais) a multidão para de andar */
      io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } });
      io.observe(root);
      loop(last);
    }

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io?.disconnect(); removeEventListener("pointermove", onMove);
      S.forEach((s) => s.tip.remove()); crowd.innerHTML = "";
    };
  }, [data]);

  const abrirPlanos = () => planos.current?.showModal();

  return (
    <>
    <div ref={ref} className={`rch ${className}`}>
      <style>{CSS}</style>
      <div className="bg" aria-hidden="true">
        <i className="b1" /><i className="b2" /><i className="b3" /><i className="b4" />
        <div className="dome" />
        <svg className="grain"><filter id="rch-n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves={2} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter><rect width="100%" height="100%" filter="url(#rch-n)" /></svg>
      </div>
      <header className="nav"><div className="in">
        <Link className="brand" href="/" aria-label={`${brand} — início`}><span aria-hidden><MarcaOasis size={22} /></span>{brand}</Link>
        <nav className="links" aria-label="Seções">
          <a href="#diferenciais">Diferenciais</a>
          <button type="button" onClick={abrirPlanos}>Planos e benefícios</button>
        </nav>
        <div className="acts"><Link className="btn ghost" href="/login">Entrar</Link><Link className="btn pri" href="/cadastro">Cadastrar</Link></div>
      </div></header>
      <main className="hero">
        <span className="kick"><i />Recrutamento pelo GitHub</span>
        <h1><span className="ph p1"><span className="w">Devs</span></span> <span className="w">que</span> <span className="ph p2"><em><span className="w">topam</span> <span className="w">conversar.</span></em></span></h1>
        <p className="lead">
          O {brand} lê os perfis públicos do GitHub e mostra os sinais que importam: linguagens, projetos, atividade e quem está disponível. Busca, pastas, comparação e cada tentativa de contato ficam num só lugar, para toda a sua equipe.
        </p>
        <div className="ctas"><Link className="btn pri" href="/cadastro">Cadastrar grátis: 20 buscas por mês</Link><button type="button" className="btn" onClick={abrirPlanos}>Ver planos e benefícios</button></div>
      </main>
      <div className="crowd" aria-hidden="true" />
      <canvas className="fx" aria-hidden="true" />
      <div className="beacon" aria-hidden="true"><div className="btile"><MarcaOasis size={38} /></div></div>
      <div className="compose" aria-hidden="true"><div className="cen"><div className="cbox"><span className="lab" /><span className="txt" /><i className="caret" /></div></div></div>
      <p className="rodape"><span>Projeto de TCC, SENAI · Dados públicos do GitHub · Ilustrações Open Peeps (CC0)</span></p>
    </div>

      {/* Mesma lista de planos do site (components/Planos), no visual claro desta página.
          Fora do .rch para os estilos de botão do hero não vazarem para os botões dos planos. */}
      <dialog ref={planos} className="popup tema-claro" aria-labelledby="titulo-planos" style={{ maxWidth: "min(72rem, calc(100vw - 2rem))", width: "100%" }}>
        <div className="relative overflow-y-auto p-6 sm:p-8">
          <button type="button" onClick={() => planos.current?.close()} aria-label="Fechar planos" className="btn btn-ghost btn-icone absolute right-3 top-3">
            <X size={18} />
          </button>
          <h2 id="titulo-planos" className="text-center text-2xl font-bold sm:text-3xl">Um plano para cada equipe</h2>
          <Planos />
        </div>
      </dialog>
    </>
  );
}

export default ColdEmailCrowdHero;
