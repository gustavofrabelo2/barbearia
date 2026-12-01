import type { ExpoConfig } from 'expo/config';

import type { BrandConfig } from './brands/types';

/**
 * Configuração dinâmica do Expo.
 *
 * Lê a variável BRAND (padrão: demo) e monta nome, ícone, splash, IDs das lojas,
 * scheme e EAS Update a partir de brands/<BRAND>/.
 *
 * Nada de segredo aqui: este arquivo vira parte do app.
 */

// Permite que este arquivo leia outros arquivos TypeScript (brands/<slug>/brand.config.ts).
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('tsx/cjs');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { usarMarca } = require('./scripts/usar-marca.js') as {
  usarMarca: (slug?: string) => string;
};

// Valida a marca e atualiza src/brand/active.generated.ts.
const slug = usarMarca(process.env.BRAND);

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { brand } = require(`./brands/${slug}/brand.config`) as { brand: BrandConfig };

const assets = `./brands/${slug}/assets`;

const config: ExpoConfig = {
  name: brand.appName,
  // Um projeto EAS por barbearia.
  slug: `barbearia-${brand.slug}`,
  version: brand.version,
  orientation: 'portrait',
  icon: `${assets}/icon.png`,
  scheme: brand.scheme,
  // Segue o modo claro/escuro do aparelho; as cores vêm do theme.ts da marca.
  userInterfaceStyle: 'automatic',
  ...(brand.eas.owner ? { owner: brand.eas.owner } : {}),

  ios: {
    bundleIdentifier: brand.ios.bundleIdentifier,
    supportsTablet: false,
    infoPlist: {
      // O app só usa criptografia padrão (HTTPS): dispensa o questionário de exportação.
      ITSAppUsesNonExemptEncryption: false,
      CFBundleDevelopmentRegion: 'pt-BR',
    },
    // Privacy manifest: motivos de uso de APIs "sensíveis" pelas bibliotecas do app.
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyAccessedAPITypes: [
        {
          // Preferências salvas no aparelho (sessão de login, AsyncStorage).
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
        {
          // Datas de arquivos (cache de imagens e de atualizações OTA).
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1'],
        },
        {
          // Tempo desde a inicialização (medições internas do React Native).
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
          NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
        },
        {
          // Espaço em disco (verificação antes de baixar atualização OTA).
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
          NSPrivacyAccessedAPITypeReasons: ['E174.1'],
        },
      ],
    },
  },

  android: {
    package: brand.android.package,
    adaptiveIcon: {
      foregroundImage: `${assets}/adaptive-foreground.png`,
      backgroundColor: brand.nativo.adaptiveIconBackground,
    },
    // Só as permissões realmente usadas. Notificações são pedidas em tempo de uso.
    permissions: [],
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      ...(brand.features.fotoPerfil ? [] : ['android.permission.CAMERA']),
    ],
  },

  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: brand.nativo.splashBackground,
        image: `${assets}/splash.png`,
        imageWidth: 160,
      },
    ],
    [
      'expo-notifications',
      {
        icon: `${assets}/notification-icon.png`,
        color: brand.nativo.notificationColor,
      },
    ],
    'expo-secure-store',
    'expo-font',
    'expo-localization',
    'expo-asset',
  ],

  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },

  // EAS Update (atualizações sem passar pela loja). O canal vem do perfil no eas.json.
  runtimeVersion: { policy: 'appVersion' },
  ...(brand.eas.projectId
    ? { updates: { url: `https://u.expo.dev/${brand.eas.projectId}` } }
    : {}),

  extra: {
    brandSlug: brand.slug,
    ...(brand.eas.projectId ? { eas: { projectId: brand.eas.projectId } } : {}),
  },
};

export default config;
