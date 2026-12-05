import React from "react";
import { Text, type TextProps } from "react-native";
import { textoSobreCor } from "../../servicos/tema";
import { useTema } from "./Tema";

/** Tinta de botões preenchidos; acompanha inclusive a cor azul e o amarelo. */
export function TextoAcao({ cor, style, ...props }: TextProps & { cor?: string }) {
  const tema = useTema();
  return <Text {...props} style={[style, { color: cor ? textoSobreCor(cor) : tema.sobreCor }]} />;
}
