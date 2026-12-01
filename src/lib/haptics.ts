import * as Haptics from 'expo-haptics';

/**
 * Vibrações curtas de resposta ao toque.
 * Se o aparelho não suportar, simplesmente não faz nada.
 */
function ignorarErro(promessa: Promise<void>): void {
  promessa.catch(() => {});
}

export const vibrar = {
  /** Toque em botão */
  toque: () => ignorarErro(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Escolha de item (dia, horário, serviço) */
  selecao: () => ignorarErro(Haptics.selectionAsync()),
  /** Ação concluída (agendamento confirmado) */
  sucesso: () => ignorarErro(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Algo deu errado */
  erro: () => ignorarErro(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
