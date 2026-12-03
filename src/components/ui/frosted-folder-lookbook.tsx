"use client"

import * as React from "react"
import Link from "next/link"

/* Frosted Folder Lookbook, adaptado para o Oásis: uma pasta de plástico translúcido com as fichas dos
   candidatos dentro. Abrir tira o prendedor, gira a capa pela lombada até ela pousar e espalha as fichas
   pela mesa; fechar guarda tudo de volta. A pedido do projeto: sem fotos, sem brilho e sem inclinar com
   o mouse; o único movimento é o de abrir e fechar. Estilos em app/estilos/pasta-portfolio.css. */

export type FolderSheet = {
  /** Linha pequena em caixa alta, ex.: "Candidato 01". */
  code?: string
  title: string
  detail?: string
  /** Pares rótulo/valor da ficha. */
  linhas?: [string, string][]
  /** Selo no pé da ficha (ex.: resultado do último contato). */
  selo?: string
  href?: string
}

export type FrostedFolderLookbookProps = {
  title?: string
  subtitle?: string
  line?: string
  footer?: string
  /** Assinatura no canto da capa, em texto simples. */
  wordmark?: string
  /** As fichas de dentro; só as quatro primeiras entram. */
  sheets?: FolderSheet[]
  openLabel?: string
  closeLabel?: string
  /** Cor do plástico. */
  tint?: string
  paper?: string
  background?: string
  defaultOpen?: boolean
  /** Abre sozinha depois de tantos ms (a animação de abertura ao entrar na página). */
  abrirApos?: number
  /** Capa: só a pasta fechada, sem botão, e o clique leva a este endereço. */
  href?: string
  onOpenChange?: (open: boolean) => void
  height?: string
  className?: string
}

// #region geometry
/* Contas de layout e movimento, sem DOM. A cena é vista de cima: as coisas deslizam na mesa, a capa gira
   na lombada e tudo assenta em molas. step() avança as molas, pose() vira o estado em posições. */
const ASPECT = 0.75
const SPINE = 0.07
const HINT_H = 26
const PRINT_RATIO = 1.36
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/* Folhas em branco que ficam na pasta: deslocamento do centro, tamanho (fração da pasta) e ângulo. */
const PAPER = [
  { dx: 0.05, dy: -0.04, w: 0.9, h: 0.955, r: -1.6 },
  { dx: 0.062, dy: 0.004, w: 0.94, h: 0.93, r: 1.1 },
  { dx: 0.055, dy: 0.036, w: 0.86, h: 0.96, r: -0.5 },
]
/* As fichas por cima delas: deslocamento lateral (da largura da pasta) e ângulo de cada uma na pilha. */
const STACK = [
  { dx: -0.02, r: -2.2 },
  { dx: 0.025, r: 1.4 },
  { dx: -0.01, r: -0.8 },
  { dx: 0.015, r: 0.6 },
]
const SPREAD_R = [-3, 1.6, -1.4, 2.8]

function layoutFor(W: number, H: number, n: number, hintH: number) {
  const compact = W < 700
  const g = compact ? 16 : W < 1100 ? 40 : 56
  const vp = compact ? 18 : 28
  const cy = hintH === 0 ? H / 2 : (H - vp - hintH) / 2
  const areaH = cy * 2 - vp * 2
  // capa (hintH 0): a pasta fechada ocupa quase todo o espaço; a orelha e o prendedor ficam à direita
  const fh = hintH === 0
    ? Math.round(Math.min(H * 0.92, (W * 0.86) / ASPECT))
    : Math.max(120, Math.round(compact ? Math.min(areaH / 1.14, (W - g * 2) / 1.1 / ASPECT) : Math.min(areaH / 1.3, H * 0.66, (W / 2 - g) / 1.23 / ASPECT)))
  const fw = Math.round(fh * ASPECT)
  const closed = { x: W / 2 - fw / 2, y: cy - fh / 2 }
  const cols = compact ? 2 : Math.max(1, n)
  const rows = Math.ceil(Math.max(1, n) / cols)
  const gap = Math.max(12, Math.round(fw * 0.06))
  const turn = Math.sin(((compact ? 1.5 : 3) * Math.PI) / 180) * (PRINT_RATIO / 2)
  const pw = Math.floor(Math.min((W - g * 2 - gap * (cols - 1)) / (cols + turn * 2), fw * 0.66, compact ? (fh * 1.1 - gap * (rows - 1)) / rows / PRINT_RATIO : fw))
  const ph = Math.round(pw * PRINT_RATIO)
  const cards = []
  for (let i = 0; i < n; i++) {
    const c = i % cols
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, n - r * cols)
    cards.push({
      x: W / 2 + (c - (inRow - 1) / 2) * (pw + gap),
      y: cy + (r - (rows - 1) / 2) * (ph + gap),
      r: compact ? SPREAD_R[i % 4] * 0.5 : SPREAD_R[i % 4],
    })
  }
  const bcW = fw * (compact ? 0.24 : 0.27)
  const jaw = { x: closed.x + fw - (bcW * 8) / 120, y: closed.y + fh * 0.415 }
  const hintTop = H - vp - hintH
  const rest = compact
    ? { x: W / 2 + fw * 0.3, y: closed.y + fh + (hintTop - closed.y - fh) * 0.52, r: -16 }
    : { x: jaw.x + fw * 0.43 + bcW * 0.92, y: closed.y + fh * 0.97, r: 18 }
  const via = compact ? { x: jaw.x + bcW * 0.55, y: jaw.y + (rest.y - jaw.y) * 0.35 } : { x: jaw.x + (rest.x - jaw.x) * 0.85, y: jaw.y }
  return { W, H, compact, g, vp, cy, fw, fh, closed, pw, ph, gap, cards, n, bcW, jaw, rest, via }
}

type Layout = ReturnType<typeof layoutFor>
type Motion = { cover: number; vc: number; clip: number; vk: number; prints: number[]; vp: number[] }

function restState(n: number, open: boolean): Motion {
  const v = open ? 1 : 0
  return { cover: v, vc: 0, clip: v, vk: 0, prints: Array.from({ length: n }, () => v), vp: Array.from({ length: n }, () => 0) }
}

/* Avança as molas em ms. A ordem vem das condições, não de um relógio:
   abrir: sai o prendedor, a capa gira e pousa, as fichas saem do topo da pilha;
   fechar: as fichas voltam a partir de baixo, a capa fecha, o prendedor volta. Devolve true quando tudo parou. */
function step(S: Motion, open: boolean, ms: number) {
  const n = S.prints.length
  let left = Math.min(ms, 100) / 1000
  while (left > 1e-6) {
    const dt = Math.min(left, 0.008)
    left -= dt
    const clipTo = open || S.cover > 0.02 ? 1 : 0
    S.vk += ((clipTo - S.clip) * 110 - S.vk * 19) * dt
    S.clip += S.vk * dt
    let home = true
    for (let i = 0; i < n; i++) if (S.prints[i] > 0.06) home = false
    const coverTo = open ? (S.clip > 0.4 || S.cover > 0.001 ? 1.07 : -0.07) : home ? -0.07 : 1.07
    S.vc += ((coverTo - S.cover) * 22 - S.vc * 5.4) * dt
    S.cover += S.vc * dt
    if (S.cover > 1) {
      S.cover = 1
      S.vc = S.vc > 0.3 ? -S.vc * 0.3 : 0
    } else if (S.cover < 0) {
      S.cover = 0
      S.vc = S.vc < -0.3 ? -S.vc * 0.24 : 0
    }
    for (let i = 0; i < n; i++) {
      const p = S.prints[i]
      const to = open
        ? (S.cover > 0.56 && (i === n - 1 || S.prints[i + 1] > 0.2)) || p > 0.02
          ? 1
          : 0
        : i === 0 || S.prints[i - 1] < 0.8 || p < 0.98
          ? 0
          : 1
      S.vp[i] += ((to - p) * 90 - S.vp[i] * 15.5) * dt
      S.prints[i] = p + S.vp[i] * dt
    }
  }
  const goal = open ? 1 : 0
  let still = Math.abs(S.clip - goal) < 0.002 && Math.abs(S.vk) < 0.02 && S.cover === goal && S.vc === 0
  for (let i = 0; i < n; i++) if (Math.abs(S.prints[i] - goal) > 0.002 || Math.abs(S.vp[i]) > 0.02) still = false
  if (still) {
    S.clip = goal
    S.vk = 0
    for (let i = 0; i < n; i++) {
      S.prints[i] = goal
      S.vp[i] = 0
    }
  }
  return still
}

function pose(L: Layout, S: Motion) {
  const angle = clamp01(S.cover) * 180
  const cos = Math.cos((angle * Math.PI) / 180)
  const leftEdge = L.compact ? 0 : Math.min(0, SPINE * L.fw + (1 - SPINE) * L.fw * cos)
  const bx = L.W / 2 - (leftEdge + L.fw) / 2
  const by = L.closed.y
  const prints = []
  for (let i = 0; i < L.n; i++) {
    const k = STACK[i % 4]
    const p = S.prints[i]
    const pc = clamp01(p)
    const hx = bx + L.fw * (0.535 + k.dx)
    const hy = by + L.fh * (0.04 + i * 0.012) + L.ph / 2
    const c = L.cards[i]
    // a ficha que desliza gira um pouco contra o movimento e endireita ao parar
    const swing = Math.max(-5, Math.min(5, S.vp[i] * 1.5)) * (c.x < hx ? 1 : -1)
    prints.push({ x: hx + (c.x - hx) * p, y: hy + (c.y - hy) * p, r: k.r + (c.r - k.r) * p + swing * Math.sin(pc * Math.PI), p })
  }
  const u = Math.max(0, Math.min(1.02, S.clip))
  const jx = (1 - u) * (1 - u) * L.jaw.x + 2 * (1 - u) * u * L.via.x + u * u * L.rest.x
  const jy = (1 - u) * (1 - u) * L.jaw.y + 2 * (1 - u) * u * L.via.y + u * u * L.rest.y
  return { bx, by, angle, front: angle < 90, clip: { x: jx, y: jy, r: L.rest.r * u }, prints }
}
// #endregion

export function FrostedFolderLookbook({
  title = "Portfólio",
  subtitle,
  line,
  footer,
  wordmark = "Oásis",
  sheets = [],
  openLabel = "Abrir portfólio",
  closeLabel = "Fechar portfólio",
  tint = "#0f766e",
  paper = "#f3f7f9",
  background = "transparent",
  defaultOpen = false,
  abrirApos,
  href,
  onOpenChange,
  height = "100svh",
  className,
}: FrostedFolderLookbookProps) {
  const capa = Boolean(href)
  const list = React.useMemo(() => sheets.slice(0, 4), [sheets])
  const n = list.length
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const [open, setOpen] = React.useState(defaultOpen)
  const [L, setL] = React.useState(null as Layout | null)

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const shellRef = React.useRef(null as HTMLDivElement | null)
  const coverRef = React.useRef(null as HTMLDivElement | null)
  const faceRef = React.useRef(null as HTMLDivElement | null)
  const bclipRef = React.useRef(null as SVGSVGElement | null)
  const sheetRefs = React.useRef([] as (HTMLDivElement | null)[])
  const m = React.useRef({ L: null as Layout | null, S: restState(n, defaultOpen), open: defaultOpen, raf: 0, last: 0, reduced: false })

  const paint = React.useCallback(() => {
    const s = m.current
    const lay = s.L
    const shell = shellRef.current
    const cover = coverRef.current
    if (!lay || !shell || !cover) return
    const P = pose(lay, s.S)
    shell.style.transform = "translate3d(" + P.bx.toFixed(2) + "px," + P.by.toFixed(2) + "px,0)"
    cover.style.transform = "rotateY(" + (-P.angle).toFixed(2) + "deg)"
    if (faceRef.current) faceRef.current.style.opacity = P.front ? "1" : "0"
    for (let i = 0; i < P.prints.length; i++) {
      const el = sheetRefs.current[i]
      if (!el) continue
      const q = P.prints[i]
      el.style.transform =
        "translate3d(" + (q.x - lay.pw / 2 - P.bx).toFixed(2) + "px," + (q.y - lay.ph / 2 - P.by).toFixed(2) + "px,0) rotate(" + q.r.toFixed(3) + "deg)"
      el.style.zIndex = P.front ? "2" : "6"
    }
    // o prendedor fica na mesa, não na pasta: desconta o deslocamento da própria pasta
    const bc = bclipRef.current
    if (bc) bc.style.transform = "translate3d(" + (P.clip.x - lay.jaw.x - (P.bx - lay.closed.x)).toFixed(2) + "px," + (P.clip.y - lay.jaw.y).toFixed(2) + "px,0) rotate(" + P.clip.r.toFixed(2) + "deg)"
  }, [])

  const kick = React.useCallback(() => {
    const s = m.current
    if (s.raf) return
    s.last = 0
    const tick = () => {
      const now = performance.now()
      const dt = s.last ? Math.min(100, now - s.last) : 16
      s.last = now
      let still = true
      if (s.reduced) s.S = restState(s.S.prints.length, s.open)
      else still = step(s.S, s.open, dt)
      paint()
      s.raf = still ? 0 : requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }, [paint])

  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    m.current.reduced = mq.matches
    const onMq = () => {
      m.current.reduced = mq.matches
      kick()
    }
    mq.addEventListener("change", onMq)
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      if (r.width < 10 || r.height < 10) return
      const lay = layoutFor(r.width, r.height, n, capa ? 0 : HINT_H)
      m.current.L = lay
      if (m.current.S.prints.length !== n) m.current.S = restState(n, m.current.open)
      setL(lay)
    })
    ro.observe(el)
    const s = m.current
    return () => {
      ro.disconnect()
      mq.removeEventListener("change", onMq)
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [n, kick, capa])

  React.useLayoutEffect(() => {
    paint()
  }, [L, paint])

  const toggle = React.useCallback(
    (next?: boolean) => {
      const s = m.current
      const to = next === undefined ? !s.open : next
      if (to === s.open) return
      s.open = to
      setOpen(to)
      if (onOpenChange) onOpenChange(to)
      kick()
    },
    [kick, onOpenChange],
  )

  // a animação de abertura ao chegar na página
  React.useEffect(() => {
    if (capa || abrirApos === undefined || !L) return
    const t = setTimeout(() => toggle(true), abrirApos)
    return () => clearTimeout(t)
  }, [capa, abrirApos, L, toggle])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, toggle])

  const fw = L ? L.fw : 0
  const fh = L ? L.fh : 0
  const pw = L ? L.pw : 0
  const vars = {
    "--ffl-bg": background,
    "--ffl-tint": tint,
    "--ffl-paper": paper,
    "--ffl-t": (L ? Math.max(11, Math.min(19, fw * 0.031)) : 12).toFixed(2) + "px",
    "--ffl-s": (L ? Math.max(7, Math.min(10.5, fw * 0.0165)) : 8).toFixed(2) + "px",
    "--ffl-c": (L ? Math.max(8.5, Math.min(13, pw * 0.056)) : 11).toFixed(2) + "px",
    "--ffl-m": (L ? Math.max(6, Math.round(pw * 0.06)) : 8) + "px",
  } as React.CSSProperties
  const pcH = fh * 0.17
  const bcW = L ? L.bcW : 0

  const ficha = (sh: FolderSheet) => (
    <>
      {sh.code && <span className="ffl-code">{sh.code}</span>}
      <span className="ffl-name">{sh.title}</span>
      {sh.detail && <span className="ffl-det">{sh.detail}</span>}
      {sh.linhas && sh.linhas.length > 0 && (
        <dl className="ffl-linhas">
          {sh.linhas.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {sh.selo && <span className="ffl-selo">{sh.selo}</span>}
    </>
  )

  const cena = (
    <div className="ffl-rig" style={{ visibility: L ? "visible" : "hidden" }}>
      <div ref={shellRef} className="ffl-shell" style={{ width: fw, height: fh }} onClick={capa ? undefined : () => toggle()}>
        <div className="ffl-back" aria-hidden="true" />
        {L && !L.compact ? <div className="ffl-tab" aria-hidden="true" /> : null}
        {PAPER.map((k, i) => (
          <div
            key={i}
            className={"ffl-paper" + (i === PAPER.length - 1 ? " ffl-ruled" : "")}
            aria-hidden="true"
            style={{
              left: ((0.5 + k.dx - k.w / 2) * 100).toFixed(2) + "%",
              top: ((0.5 + k.dy - k.h / 2) * 100).toFixed(2) + "%",
              width: (k.w * 100).toFixed(2) + "%",
              height: (k.h * 100).toFixed(2) + "%",
              transform: "rotate(" + k.r + "deg)",
            }}
          />
        ))}
        {list.map((sh, i) => (
          <div
            key={i}
            ref={(el) => {
              sheetRefs.current[i] = el
            }}
            className="ffl-sheet"
            style={{ width: pw, height: L ? L.ph : 0 }}
            aria-hidden={!open}
            onClick={(e) => {
              if (m.current.open) e.stopPropagation()
            }}
          >
            {sh.href && !capa ? (
              <Link href={sh.href} className="ffl-in" tabIndex={open ? 0 : -1} aria-label={sh.title}>
                {ficha(sh)}
              </Link>
            ) : (
              <div className="ffl-in">{ficha(sh)}</div>
            )}
          </div>
        ))}
        <div ref={coverRef} className="ffl-cover" style={{ left: SPINE * 100 + "%", transformOrigin: "0 50%" }}>
          <div ref={faceRef} className="ffl-face">
            <div className="ffl-head">
              <h2 className="ffl-title">{title}</h2>
              {subtitle ? <p>{subtitle}</p> : null}
              {line ? <p>{line}</p> : null}
            </div>
            <div className="ffl-foot">
              {footer ? <p>{footer}</p> : <span />}
              {wordmark ? <span className="ffl-mark">{wordmark}</span> : null}
            </div>
            <svg className="ffl-pclip" viewBox="0 0 24 94" width={pcH * (24 / 94)} height={pcH} style={{ top: -pcH * 0.13 }} aria-hidden="true">
              <defs>
                <linearGradient id={uid + "p"} x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(18 .5 .5)">
                  <stop offset="0" stopColor="#8fa1a6" />
                  <stop offset=".5" stopColor="#c9d6d9" />
                  <stop offset="1" stopColor="#6d7d82" />
                </linearGradient>
              </defs>
              <path d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30" fill="none" stroke={"url(#" + uid + "p)"} strokeWidth="2.1" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        <div className="ffl-spine" style={{ width: SPINE * 100 + "%" }} aria-hidden="true" />
        <svg
          ref={bclipRef}
          className="ffl-bclip"
          viewBox="0 0 120 64"
          width={bcW}
          height={bcW * (64 / 120)}
          style={{ marginLeft: fw - bcW * (104 / 120), marginTop: fh * 0.415 - bcW * (32 / 120), transformOrigin: "80% 50%" }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={uid + "w"} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d9e2e4" />
              <stop offset=".5" stopColor="#8b9a9f" />
              <stop offset="1" stopColor="#c3cfd2" />
            </linearGradient>
          </defs>
          <path d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49" fill="none" stroke={"url(#" + uid + "w)"} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" fill="#16191b" />
          <path d="M76 5v54" stroke="#3b4246" strokeWidth="1.4" />
        </svg>
      </div>
    </div>
  )

  return (
    <div ref={rootRef} className={"ffl-root" + (open ? " ffl-open" : "") + (className ? " " + className : "")} style={{ ...vars, height, minHeight: height }}>
      <div className="ffl-glow" aria-hidden="true" />
      {capa ? (
        <Link href={href!} className="ffl-capa-link" aria-label={`Abrir portfólio ${title}`}>
          {cena}
        </Link>
      ) : (
        <>
          {cena}
          <button type="button" className="ffl-hint" style={{ bottom: L ? L.vp : 18, height: HINT_H }} aria-expanded={open} onClick={() => toggle()}>
            <i aria-hidden="true" />
            {open ? closeLabel : openLabel}
          </button>
        </>
      )}
    </div>
  )
}

export default FrostedFolderLookbook
