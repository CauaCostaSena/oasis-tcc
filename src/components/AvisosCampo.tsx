"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";

type Campo = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Mensagem em português a partir do que falhou (o texto do navegador muda com o idioma dele). */
function mensagem(el: Campo): string {
  const v = el.validity;
  if (v.customError) return el.validationMessage; // senha e outras regras do próprio site
  if (v.valueMissing) {
    if (el instanceof HTMLSelectElement) return "Escolha uma opção da lista.";
    if (el.type === "checkbox") return "Marque esta opção para continuar.";
    if (el.type === "radio") return "Escolha uma das opções.";
    if (el.type === "file") return "Escolha um arquivo.";
    return "Preencha este campo.";
  }
  if (v.typeMismatch) return el.type === "email" ? "Digite um e-mail válido, como nome@empresa.com.br." : "Digite um endereço válido.";
  if (v.tooShort && "minLength" in el) return `Use pelo menos ${el.minLength} caracteres (agora são ${el.value.length}).`;
  if (v.tooLong && "maxLength" in el) return `Use no máximo ${el.maxLength} caracteres.`;
  if (v.patternMismatch) return el.title || "Confira o formato deste campo.";
  if (v.rangeUnderflow && "min" in el) return `O menor valor aceito é ${el.min}.`;
  if (v.rangeOverflow && "max" in el) return `O maior valor aceito é ${el.max}.`;
  if (v.badInput) return "Digite um número válido.";
  return "Confira este campo.";
}

/**
 * Troca o balão nativo de validação ("Preencha este campo.") por um aviso no visual do site, preso
 * embaixo do campo. Fica no layout raiz e vale para todo formulário. É um popover, então aparece
 * também por cima dos pop-ups (<dialog>).
 */
export default function AvisosCampo() {
  const ref = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");

  useEffect(() => {
    const pop = ref.current;
    if (!pop) return;
    let alvo: Campo | null = null;
    let ultimo = 0;

    const posicionar = () => {
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      if (!alvo.isConnected || (r.width === 0 && r.height === 0)) return fechar();
      pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8))}px`;
      pop.style.top = `${r.bottom + 10}px`;
    };
    const fechar = () => {
      alvo?.classList.remove("campo-invalido");
      alvo?.removeAttribute("aria-invalid");
      alvo = null;
      if (pop.matches(":popover-open")) pop.hidePopover();
    };

    const invalido = (e: Event) => {
      const el = e.target as Campo;
      e.preventDefault();
      // Um envio dispara "invalid" em todos os campos errados ao mesmo tempo: mostra só o primeiro.
      const agora = performance.now();
      if (agora - ultimo < 100) return;
      ultimo = agora;
      fechar();
      alvo = el;
      el.classList.add("campo-invalido");
      el.setAttribute("aria-invalid", "true");
      setTexto(mensagem(el));
      if (pop.matches(":popover-open")) pop.hidePopover();
      pop.showPopover(); // reabrir põe o aviso acima de um pop-up aberto depois
      posicionar();
      el.focus({ preventScroll: false });
      requestAnimationFrame(posicionar);
    };
    const digitou = (e: Event) => {
      if (e.target !== alvo || !alvo) return;
      if (alvo.validity.valid) fechar();
      else setTexto(mensagem(alvo));
    };
    const focou = (e: FocusEvent) => {
      if (alvo && e.target !== alvo && e.target !== pop) fechar();
    };

    document.addEventListener("invalid", invalido, true);
    document.addEventListener("input", digitou, true);
    document.addEventListener("change", digitou, true);
    document.addEventListener("focusin", focou);
    document.addEventListener("submit", fechar, true);
    addEventListener("scroll", posicionar, true);
    addEventListener("resize", posicionar);
    return () => {
      document.removeEventListener("invalid", invalido, true);
      document.removeEventListener("input", digitou, true);
      document.removeEventListener("change", digitou, true);
      document.removeEventListener("focusin", focou);
      document.removeEventListener("submit", fechar, true);
      removeEventListener("scroll", posicionar, true);
      removeEventListener("resize", posicionar);
    };
  }, []);

  return (
    <div ref={ref} popover="manual" role="alert" className="aviso-campo">
      <CircleAlert size={16} aria-hidden />
      <span>{texto}</span>
    </div>
  );
}
