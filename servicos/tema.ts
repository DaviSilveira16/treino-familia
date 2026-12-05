/** Identidade Essencial. A cor escolhida pela pessoa permanece independente. */
export const cores = {
  fundo: "#101713", superficie: "#1A241E", superficieElevada: "#202D24",
  campo: "#111B15", borda: "#34463B", bordaCampo: "#63776A",
  texto: "#F1F5F2", secundario: "#BBC8BF", discreto: "#A8B8AD",
  perigo: "#FFB4AB", fundoPerigo: "#38211F", aviso: "#F1D699", fundoAviso: "#342C1D",
  sobreposicao: "#050C08CC",
} as const;
export const espacos = { minimo: 4, pequeno: 8, medio: 12, interno: 16, secao: 24, amplo: 32 } as const;
export const tipografia = { legenda: 13, corpo: 15, campo: 16, subtitulo: 18, titulo: 28 } as const;
export const TEMAS = [
  { nome: "Verde", cor: "#35D07F" }, { nome: "Azul escuro", cor: "#0878D1" },
  { nome: "Rosa", cor: "#FF5CA8" }, { nome: "Roxo", cor: "#A78BFA" },
  { nome: "Vermelho", cor: "#F05252" }, { nome: "Laranja", cor: "#FB923C" },
  { nome: "Ciano", cor: "#22D3EE" }, { nome: "Amarelo", cor: "#FACC15" },
] as const;
export const COR_PADRAO = TEMAS[0].cor;
export function obterCorTema(valor: unknown): string {
  return typeof valor === "string" && TEMAS.some(t => t.cor === valor) ? valor : COR_PADRAO;
}
function luminancia(cor: string) {
  const rgb = cor.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  if (!rgb) return 0;
  const canais = rgb.slice(1).map(c => parseInt(c, 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return canais[0] * .2126 + canais[1] * .7152 + canais[2] * .0722;
}
export function contraste(a: string, b: string) {
  const x = luminancia(a), y = luminancia(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
export function textoSobreCor(cor: string) {
  return contraste(cor, "#FFFFFF") >= contraste(cor, "#000000") ? "#FFFFFF" : "#000000";
}
/** Clareia apenas a tinta do texto. A preferência e o preenchimento não mudam. */
export function corDeTexto(cor: string, fundo: string = cores.superficieElevada): string {
  if (!/^#[\da-f]{6}$/i.test(cor)) return cores.texto;
  if (contraste(cor, fundo) >= 4.5) return cor;
  const canais = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16));
  for (let mistura = .05; mistura <= 1; mistura += .05) {
    const tinta = "#" + canais.map(c => Math.round(c + (255 - c) * mistura).toString(16).padStart(2, "0")).join("");
    if (contraste(tinta, fundo) >= 4.5) return tinta;
  }
  return cores.texto;
}
