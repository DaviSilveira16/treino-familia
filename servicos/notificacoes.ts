export type Notificacao = { titulo: string; mensagem: string };
let apresentar: ((notificacao: Notificacao) => void) | undefined;
export function receberNotificacoes(ouvinte: (notificacao: Notificacao) => void) {
  apresentar = ouvinte;
  return () => { if (apresentar === ouvinte) apresentar = undefined; };
}
export function mostrarNotificacao(titulo: string, mensagem: string) {
  if (!apresentar) return false;
  apresentar({ titulo, mensagem });
  return true;
}
