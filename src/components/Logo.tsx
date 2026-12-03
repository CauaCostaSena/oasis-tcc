// Logo do Oásis (dez/2026): palmeira com folhas que terminam em nós de circuito e marcas de código,
// sobre uma duna que vira onda. Traço em currentColor, para seguir o tema. Abaixo de 40px usa a versão
// `simples` (traço mais grosso, sem as marcas pequenas), porque os detalhes somem.

// Lado direito; o esquerdo é o espelho em x = 32.
const FOLHAS = ["M32 21C33 14 38 10.5 42.5 12.5", "M32 21C37 17.5 44 18 46.3 22.6", "M32 21C38 21.5 41.5 25.5 41.1 30.4"];
const NERVURAS = ["M42.5 12.5L39.4 15.6", "M46.3 22.6L42.9 22", "M41.1 30.4L38.7 28.2"];
const NOS: [number, number][] = [
  [42.5, 12.5],
  [46.3, 22.6],
  [41.1, 30.4],
  [35.3, 25],
];
const CODIGO = ["M35.6 14.9h2.3v2.3", "M40.4 20.4l1.5 1.5-1.5 1.5", "M36.4 26.6v2.2h2.2"];

export function MarcaOasis({ size = 32, simples = size < 40, className }: { size?: number; simples?: boolean; className?: string }) {
  const traco = simples ? 2.1 : 0.85;
  const no = simples ? 1.9 : 1.05;
  return (
    <svg
      viewBox="9 8 46 48"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={traco}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {[false, true].map((espelho) => (
        <g key={String(espelho)} transform={espelho ? "matrix(-1 0 0 1 64 0)" : undefined}>
          {FOLHAS.map((d) => (
            <path key={d} d={d} />
          ))}
          {!simples && NERVURAS.map((d) => <path key={d} d={d} />)}
          <path d="M32 21L35.3 25" />
          {NOS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={no} fill="currentColor" stroke="none" />
          ))}
          {!simples && CODIGO.map((d) => <path key={d} d={d} strokeWidth={traco * 0.8} />)}
        </g>
      ))}
      <path d="M31.2 22L30.6 40M32.8 22L34.6 40" />
      <path d="M15.8 43C19 39 23 36.5 26 36.7C29 37 31 40 35 41.5C40 43 45 43.5 48.6 44C46 50 40 54.3 32.2 54.3C24 54.3 18.5 49 15.8 43Z" />
      <path d="M26 36.7C24.5 39 25.5 42 29 43.5" />
      {!simples && <path d="M17.6 46.6C21 45 25 47.5 29 46.8S38 45.5 46.8 46.5M20.2 50.1C24 49 27 51.3 31 50.5S39 49.3 44.5 50" />}
    </svg>
  );
}

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`display inline-flex items-center gap-2 text-xl font-bold ${className}`}>
      <MarcaOasis size={34} className="text-primary" />
      Oásis
    </span>
  );
}
