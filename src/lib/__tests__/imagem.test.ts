import { describe, expect, it } from 'vitest';

import { medidasReduzidas, nomeDeArquivoDaFoto } from '@/lib/imagem';

describe('medidasReduzidas', () => {
  it('reduz foto deitada pelo lado maior', () => {
    expect(medidasReduzidas(4000, 3000)).toEqual({ largura: 800, altura: 600 });
  });

  it('reduz foto em pé pelo lado maior', () => {
    expect(medidasReduzidas(3000, 4000)).toEqual({ largura: 600, altura: 800 });
  });

  it('não aumenta foto pequena', () => {
    expect(medidasReduzidas(500, 300)).toEqual({ largura: 500, altura: 300 });
  });

  it('nunca chega a zero pixel', () => {
    expect(medidasReduzidas(10000, 2)).toEqual({ largura: 800, altura: 1 });
  });
});

describe('nomeDeArquivoDaFoto', () => {
  // Mesma regra do banco (migration 20261205000100_fotos.sql).
  const regraDoBanco = /^[A-Za-z0-9_-]+\.(webp|jpg|png)$/;

  it('gera nome aceito pelo banco, com a extensão do tipo', () => {
    expect(nomeDeArquivoDaFoto('image/webp', 1700000000000, 0.5)).toMatch(regraDoBanco);
    expect(nomeDeArquivoDaFoto('image/png')).toMatch(/\.png$/);
    expect(nomeDeArquivoDaFoto('image/jpeg')).toMatch(/\.jpg$/);
  });

  it('gera nomes diferentes a cada envio', () => {
    expect(nomeDeArquivoDaFoto('image/webp', 1, 0.1)).not.toBe(nomeDeArquivoDaFoto('image/webp', 1, 0.2));
  });
});
