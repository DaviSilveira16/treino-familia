import type { ImagePickerAsset } from "expo-image-picker";
import { supabase } from "../supabase";
import { prepararFotoExercicio } from "./fotoExercicio";

export async function enviarFotoPerfil(usuarioId: string, imagem: ImagePickerAsset,
  obterMetadados: (adicionais: Record<string, unknown>) => Promise<Record<string, unknown>>) {
  async function conferirConta() {
    const { data, error } = await supabase.auth.getSession();
    if (error || !usuarioId || data.session?.user.id !== usuarioId)
      throw new Error("A conta ativa mudou. Abra o perfil novamente.");
  }
  await conferirConta();
  const { arquivoImagem, contentType, extensao } = await prepararFotoExercicio(imagem);
  await conferirConta();
  const caminho = `${usuarioId}/avatar.${extensao}`;
  const bucket = supabase.storage.from("avatars");
  const { error: erroUpload } = await bucket.upload(caminho, arquivoImagem, { upsert: true, contentType });
  if (erroUpload) throw erroUpload;
  const { data } = bucket.getPublicUrl(caminho);
  const url = `${data.publicUrl}?v=${Date.now()}`;
  const metadados = await obterMetadados({ foto_url: url });
  await conferirConta();
  const { error } = await supabase.auth.updateUser({ data: metadados });
  if (error) throw error;
  return url;
}
