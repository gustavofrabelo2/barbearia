import type { BrandConfig } from '@brands/types';

import { brand as marcaAtiva, fonts, images, theme } from './active.generated';

/**
 * Ponto único de acesso à marca ativa.
 * Use sempre `import { brand } from '@/brand'`, nunca importe de brands/<slug> direto.
 */

// Em desenvolvimento, o .env.local pode apontar o app para o Supabase local.
// São valores públicos (URL e anon key), por isso podem usar EXPO_PUBLIC_.
const urlLocal = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const chaveLocal = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const brand: BrandConfig = {
  ...marcaAtiva,
  supabase: {
    url: urlLocal || marcaAtiva.supabase.url,
    anonKey: chaveLocal || marcaAtiva.supabase.anonKey,
  },
};

export const features = brand.features;

export { fonts, images, theme };
