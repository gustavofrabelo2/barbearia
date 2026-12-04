/**
 * Formato de tudo que muda de uma barbearia para outra.
 * Cada pasta brands/<slug>/ precisa exportar objetos nestes formatos.
 *
 * ATENÇÃO: tudo aqui vai para o navegador e é público.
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
  /** Login com Google. */
  loginGoogle: boolean;
  /** Entrar com Apple. */
  loginApple: boolean;
  /** Foto de perfil. */
  fotoPerfil: boolean;
  /**
   * Botão "Testar como visitante" (conta temporária, login anônimo do Supabase).
   * Só para a demo do portfólio. Numa barbearia de verdade: false, e o login
   * anônimo DESLIGADO no painel do Supabase (é isso que protege de verdade).
   */
  modoVisitante: boolean;
  /**
   * Botão "Testar como admin" (admin de demonstração). Só para a demo do portfólio.
   * Quem protege de verdade é o banco: só funciona com shop_settings.demo_mode
   * ligado (padrão desligado). Numa barbearia de verdade: false.
   */
  adminDemo: boolean;
}

export interface OnboardingSlide {
  titulo: string;
  texto: string;
}

export interface BrandConfig {
  /** Identificador da marca. Igual ao nome da pasta. Só letras minúsculas, números e hífen. */
  slug: string;
  /** Nome curto (título da aba do navegador). */
  appName: string;
  /** Nome da barbearia usado nos textos do site. */
  shopName: string;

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
    /** Destaques mostrados na página pública (antes eram os slides do app). */
    onboarding: OnboardingSlide[];
  };

  features: BrandFeatures;
}

/** Paleta de cores de um modo (claro ou escuro). */
export interface ThemeColors {
  /** Cor de destaque da marca (botões principais). */
  primary: string;
  /** Texto/ícone em cima de primary. */
  onPrimary: string;
  /** Destaque secundário. */
  secondary: string;
  /** Fundo das páginas. */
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
  /** Película escura atrás de modais. */
  overlay: string;
}

export interface ThemeTokens {
  /** Arredondamento dos cantos, em px. */
  radius: { sm: number; md: number; lg: number };
  /** Famílias de fonte (CSS). As fontes são carregadas em fonts.ts. */
  fonts: { heading: string; body: string };
  /** Espaçamento entre letras dos títulos, em px. */
  headingLetterSpacing: number;
  /** Títulos em maiúsculas? */
  headingUppercase: boolean;
}

export interface BrandTheme {
  /** Modo usado quando o navegador não informa preferência. */
  defaultMode: 'light' | 'dark';
  /** true = segue o modo do aparelho; false = usa sempre defaultMode. */
  followSystem: boolean;
  light: ThemeColors;
  dark: ThemeColors;
  tokens: ThemeTokens;
}
