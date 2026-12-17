// Prazo para um aviso sumir sozinho. O relógio corre sempre, a partir da montagem (novos renders
// não o reiniciam); se o prazo acaba com o mouse em cima, o aviso fica até o mouse sair.
import { useEffect, useRef } from "react";

export function usePrazo(duracao: number, aoAcabar: () => void) {
  const acabar = useRef(aoAcabar);
  useEffect(() => {
    acabar.current = aoAcabar;
  });
  const estado = useRef({ sobre: false, venceu: false });

  useEffect(() => {
    const t = setTimeout(() => {
      estado.current.venceu = true;
      if (!estado.current.sobre) acabar.current();
    }, duracao);
    return () => clearTimeout(t);
  }, [duracao]);

  return {
    onMouseEnter: () => {
      estado.current.sobre = true;
    },
    onMouseLeave: () => {
      estado.current.sobre = false;
      if (estado.current.venceu) acabar.current();
    },
  };
}
