/**
 * Formato de tudo que muda de uma barbearia para outra.
 * Cada pasta brands/<slug>/ precisa exportar objetos nestes formatos.
 *
 * ATENÇÃO: tudo aqui vai dentro do app e é público.
 * Nunca coloque service_role, chave do Asaas ou qualquer senha.
 */

/** Funcionalidades opcionais, ligadas/desligadas por marca. */
export interface BrandFeatures {
  /** Planos de assinatura (clube do barbeiro). */
  assinaturas: boolean;
  /** Cobrança avulsa do agendamento pelo checkout do Asaas. */
  pagamentoNoApp: boolean;
  /** Programa de fidelidade (reservado para evolução futura). */
  fidelidade: boolean;
  /** Mais de uma unidade. A base atual só suporta false. */
  multiplasUnidades: false;
  /** Login com Google. Se ligar, ligue também loginApple (exigência da Apple). */
  loginGoogle: boolean;
  /** Entrar com Apple. */
  loginApple: boolean;
  /** Foto de perfil (pede permissão de câmera/galeria). */
  fotoPerfil: boolean;
}

export interface OnboardingSlide {
  titulo: string;
  texto: string;
}

export interface BrandConfig {
  /** Identificador da marca. Igual ao nome da pasta. Só letras minúsculas, números e hífen. */
  slug: string;
  /** Nome que aparece embaixo do ícone e nas lojas. */
  appName: string;
  /** Nome da barbearia usado nos textos do app. */
  shopName: string;
  /** Versão exibida nas lojas (ex.: 1.0.0). O número do build é controlado pelo EAS. */
  version: string;

  ios: { bundleIdentifier: string };
  android: { package: string };
  /** Prefixo dos links que abrem o app (ex.: barbeariademo://). */
  scheme: string;

  eas: {
    /** ID do projeto no EAS (expo.dev). Preenchido por `eas init`. */
    projectId: string | null;
    /** Conta/organização dona do projeto no Expo. */
    owner: string | null;
  };

  /** Backend desta barbearia. A anon key é pública por natureza (protegida pelo RLS). */
  supabase: { url: string; anonKey: string };

  /** Fuso usado para exibir horários. */
  timezone: string;

  links: {
    politicaPrivacidade: string;
    termosUso: string;
  };

  contato: {
    /** Só números, com DDI e DDD (ex.: 5511999999999). */
    whatsapp: string;
    /** Sem @. */
    instagram: string;
    endereco: string;
    /** Link do Google Maps. */
    mapaUrl: string;
  };

  boasVindas: {
    titulo: string;
    subtitulo: string;
    onboarding: OnboardingSlide[];
  };

  features: BrandFeatures;

  /** Cores usadas fora do app (tela de abertura, ícone Android, notificação). */
  nativo: {
    splashBackground: string;
    adaptiveIconBackground: string;
    notificationColor: string;
  };
}

/** Paleta de cores de um modo (claro ou escuro). */
export interface ThemeColors {
  /** Cor de destaque da marca (botões principais). */
  primary: string;
  /** Texto/ícone em cima de primary. */
  onPrimary: string;
  /** Destaque secundário. */
  secondary: string;
  /** Fundo das telas. */
  background: string;
  /** Fundo de cartões. */
  surface: string;
  /** Fundo de elementos sobre cartões (campos, chips). */
  surfaceAlt: string;
  border: string;
  text: string;
  /** Texto de apoio. Precisa ter contraste AA sobre background e surface. */
  textMuted: string;
  success: string;
  error: string;
  warning: string;
  /** Texto/ícone em cima de success, error e warning. */
  onStatus: string;
  /** Película escura atrás de sheets/modais. */
  overlay: string;
}

export interface ThemeTokens {
  radius: { sm: number; md: number; lg: number; full: number };
  spacing: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number };
  /** Nomes das famílias carregadas em fonts.ts. */
  fonts: { heading: string; body: string; bodyMedium: string; bodyBold: string };
  fontSize: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    display: number;
  };
  /** Espaçamento entre letras dos títulos. */
  headingLetterSpacing: number;
  /** Títulos em maiúsculas? */
  headingUppercase: boolean;
}

export interface BrandTheme {
  /** Modo usado quando o aparelho não informa preferência. */
  defaultMode: 'light' | 'dark';
  /** true = segue o modo do aparelho; false = usa sempre defaultMode. */
  followSystem: boolean;
  light: ThemeColors;
  dark: ThemeColors;
  tokens: ThemeTokens;
}
