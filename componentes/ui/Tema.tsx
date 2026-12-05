import React, { createContext, useContext, useMemo } from "react";
import { COR_PADRAO, corDeTexto, textoSobreCor } from "../../servicos/tema";

const Tema = createContext({ cor: COR_PADRAO as string, tinta: corDeTexto(COR_PADRAO), sobreCor: textoSobreCor(COR_PADRAO) });
export function ProvedorTema({ cor, children }: { cor: string; children: React.ReactNode }) {
  const valor = useMemo(() => ({ cor, tinta: corDeTexto(cor), sobreCor: textoSobreCor(cor) }), [cor]);
  return <Tema.Provider value={valor}>{children}</Tema.Provider>;
}
export const useTema = () => useContext(Tema);
