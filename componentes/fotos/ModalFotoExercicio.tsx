import { TextoAcao } from "../ui/TextoAcao";
import { cores, corDeTexto } from "../../servicos/tema";
import React, { useRef } from "react";
import { Image, Modal, Platform, Text, TouchableOpacity, View } from "react-native";
import type { ExercicioComFoto } from "./useFotoExercicio";
import { useFocoModalWeb } from "../../servicos/useFocoModalWeb";

export default function ModalFotoExercicio({ origemFotoAberta, focoOrigemRef, fotoCarregandoId, corTema, escolherFonteFoto, onFechar, onExcluir }: {
  origemFotoAberta: ExercicioComFoto | null;
  focoOrigemRef?: React.RefObject<HTMLElement | null>;
  fotoCarregandoId: string | null;
  corTema: string;
  escolherFonteFoto: (fonte: "biblioteca" | "camera") => void;
  onFechar: () => void;
  onExcluir?: () => void;
}) {
  const container = useRef<React.ComponentRef<typeof View> | null>(null);
  useFocoModalWeb(Boolean(origemFotoAberta), container, focoOrigemRef);
  return (
    <Modal
        transparent
        animationType="fade"
        visible={Boolean(origemFotoAberta)}
        onRequestClose={onFechar}
        statusBarTranslucent
      >
        <View ref={container} accessibilityViewIsModal
          style={{
            flex: 1,
            backgroundColor: "#000D",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: 480,
              alignSelf: "center",
              backgroundColor: cores.superficie,
              borderRadius: 18,
              padding: 16,
              gap: 14,
              borderWidth: 1,
              borderColor: cores.borda,
            }}
          >
            <Text
              style={{
                color: cores.texto,
                fontSize: 20,
                fontWeight: "700",
                textAlign: "center",
              }}
            >
              Visualizar foto
            </Text>
            <Text
              style={{
                color: cores.secundario,
                fontSize: 14,
                textAlign: "center",
              }}
              numberOfLines={2}
            >
              {origemFotoAberta?.name ?? "Foto do exercício"}
            </Text>
            {origemFotoAberta?.photo_url ? (
              <Image
                accessibilityLabel={`Foto do exercício ${origemFotoAberta.name}`}
                source={{ uri: origemFotoAberta.photo_url }}
                resizeMode="contain"
                style={{
                  width: "100%",
                  height: 280,
                  maxHeight: "55%",
                  borderRadius: 12,
                  backgroundColor: "#0D110F",
                }}
              />
            ) : (
              <View
                style={{
                  width: "100%",
                  height: 160,
                  borderRadius: 12,
                  backgroundColor: "#0D110F",
                  borderWidth: 1,
                  borderColor: cores.borda,
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 18,
                }}
              >
                <Text
                  style={{
                    color: cores.secundario,
                    textAlign: "center",
                    lineHeight: 21,
                  }}
                >
                  Este exercício ainda não tem foto. Escolha uma imagem da
                  galeria para adicioná-la.
                </Text>
              </View>
            )}
            {Platform.OS !== "web" ? (
              <>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Escolher uma foto da galeria"
                  style={{
                    minHeight: 50,
                    justifyContent: "center",
                    alignItems: "center",
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: corTema,
                  }}
                  disabled={Boolean(fotoCarregandoId)}
                  onPress={() => escolherFonteFoto("biblioteca")}
                >
                  <TextoAcao style={{ color: cores.fundo, fontWeight: "700" }}>
                    Escolher foto da galeria
                  </TextoAcao>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => escolherFonteFoto("camera")}
                  disabled={Boolean(fotoCarregandoId)}
                  style={{
                    minHeight: 46,
                    justifyContent: "center",
                    padding: 11,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: corTema,
                  }}
                >
                  <Text
                    style={{
                      color: corDeTexto(corTema),
                      fontWeight: "700",
                      textAlign: "center",
                    }}
                  >
                    Tirar foto com a câmera
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
            {origemFotoAberta?.photo_path && onExcluir ? (
              <TouchableOpacity
                accessibilityRole="button"
                disabled={Boolean(fotoCarregandoId)}
                onPress={onExcluir}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Text style={{ color: "#F29B9B", fontWeight: "700", textAlign: "center" }}>Excluir foto</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onFechar}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text style={{ color: cores.secundario, textAlign: "center" }}>
                Fechar visualização
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
  );
}
