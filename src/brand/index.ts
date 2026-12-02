import type { BrandConfig } from '@brands/types';
import { brand as marcaAtiva } from '@marca/brand.config';
import { images } from '@marca/images';
import { theme } from '@marca/theme';

/**
 * Ponto único de acesso à marca ativa (escolhida no build por BRAND=<slug>).
 * Use sempre `import { brand } from '@/brand'`, nunca importe de brands/<slug> direto.
 */

// Em desenvolvimento, o .env.local pode apontar o site para o Supabase local.
// São valores públicos (URL e anon key), por isso podem usar VITE_.
const urlLocal = import.meta.env.VITE_SUPABASE_URL?.trim();
const chaveLocal = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const brand: BrandConfig = {
  ...marcaAtiva,
  supabase: {
    url: urlLocal || marcaAtiva.supabase.url,
    anonKey: chaveLocal || marcaAtiva.supabase.anonKey,
  },
};

export const features = brand.features;

export { images, theme };
