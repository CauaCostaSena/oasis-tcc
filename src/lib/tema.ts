// Tema do site (só no navegador). O CSS olha data-tema="claro" no <html>; sem ele é o escuro.
// O script do app/layout.tsx aplica o mesmo antes da primeira pintura.

export type ModoTema = "claro" | "escuro" | "sistema";

export function modoSalvo(): ModoTema {
  try {
    const t = localStorage.getItem("tema");
    if (t === "claro" || t === "sistema") return t;
  } catch {}
  return "escuro";
}

export function aplicarTema(modo: ModoTema) {
  const d = document.documentElement;
  const claro = modo === "claro" || (modo === "sistema" && matchMedia("(prefers-color-scheme: light)").matches);
  // Troca seca: desliga as transições do site por um quadro, senão cada card anima a cor e a tela engasga.
  d.dataset.trocandoTema = "";
  if (claro) d.dataset.tema = "claro";
  else delete d.dataset.tema;
  void d.offsetHeight; // aplica as cores novas já sem transição
  requestAnimationFrame(() => delete d.dataset.trocandoTema);
  try {
    localStorage.setItem("tema", modo);
  } catch {}
}
