import type { BrandConfig } from '../types';

/**
 * Marca de exemplo (barbearia fictícia). Ponto de partida de toda marca nova.
 * Tudo aqui é público: NUNCA coloque service_role, chave do Asaas ou senhas.
 */
export const brand: BrandConfig = {
  slug: 'demo',
  appName: 'Navalha & Co.',
  shopName: 'Navalha & Co. Barbearia',

  // Troque pelos dados do projeto Supabase desta barbearia (Settings > API).
  // Em desenvolvimento local, o .env.local sobrescreve estes valores.
  supabase: {
    url: 'https://SEU-PROJETO.supabase.co',
    anonKey: 'COLE_AQUI_A_ANON_KEY_PUBLICA',
  },

  timezone: 'America/Sao_Paulo',

  links: {
    politicaPrivacidade: 'https://exemplo.com.br/privacidade',
    termosUso: 'https://exemplo.com.br/termos',
  },

  contato: {
    whatsapp: '5511999999999',
    instagram: 'navalhaeco',
    endereco: 'Rua das Tesouras, 123 - Centro, São Paulo - SP',
    mapaUrl: 'https://maps.google.com/?q=Rua+das+Tesouras+123+Sao+Paulo',
  },

  boasVindas: {
    titulo: 'Seu estilo, no seu horário',
    subtitulo: 'Agende seu corte em segundos, sem ligar e sem esperar.',
    onboarding: [
      {
        titulo: 'Agende em segundos',
        texto: 'Escolha os serviços e o horário que cabe no seu dia, direto pelo celular.',
      },
      {
        titulo: 'Nunca perca a hora',
        texto: 'Seus horários ficam guardados na sua conta. Precisou desmarcar? Resolva pelo site.',
      },
      {
        titulo: 'Clube do assinante',
        texto: 'Assine um plano e mantenha o visual em dia pagando menos.',
      },
    ],
  },

  features: {
    assinaturas: true,
    pagamentoNoApp: false,
    fidelidade: false,
    multiplasUnidades: false,
    loginGoogle: false,
    loginApple: false,
    fotoPerfil: false,
    // Demo do portfólio: deixa visitantes testarem sem criar conta.
    modoVisitante: true,
    // Demo do portfólio: recrutadores podem abrir o painel do admin (dados voltam ao original todo dia).
    adminDemo: true,
  },
};
