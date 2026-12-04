import { useMutation } from '@tanstack/react-query';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { gravarFoto } from '@/features/admin/api';
import { mensagemDeErroFoto } from '@/features/admin/erros';
import { apagarFotoSemFalhar, enviarFoto, urlDaFoto, type TipoDeFoto } from '@/features/fotos/api';
import { juntarClasses } from '@/lib/classes';
import { t } from '@/strings/pt-BR';

interface Props {
  tipo: TipoDeFoto;
  /** Cadastro já salvo (a foto fica numa pasta com o id dele). */
  id: string;
  caminhoAtual: string | null;
  /** Avisa a página para recarregar a lista. */
  aoMudar: () => void;
}

/**
 * Envia e troca a foto na hora (sem esperar o botão Salvar do formulário).
 * Ordem: envia a nova -> grava no cadastro -> apaga a antiga. Se algo falhar
 * no meio, o cadastro continua apontando para uma foto que existe.
 */
export function CampoDeFoto({ tipo, id, caminhoAtual, aoMudar }: Props) {
  const idDoCampo = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [caminho, setCaminho] = useState(caminhoAtual);
  const redonda = tipo === 'barbeiros';

  const troca = useMutation({
    mutationFn: async (arquivo: File | null) => {
      const novo = arquivo ? await enviarFoto(tipo, id, arquivo) : null;
      await gravarFoto(tipo, id, novo);
      await apagarFotoSemFalhar(caminho);
      return novo;
    },
    onSuccess: (novo) => {
      setCaminho(novo);
      aoMudar();
    },
  });

  const url = urlDaFoto(caminho);

  return (
    <div className="flex items-center gap-4">
      <div
        className={juntarClasses(
          'flex size-20 shrink-0 items-center justify-center overflow-hidden border border-border bg-surface-alt',
          redonda ? 'rounded-full' : 'rounded-md',
        )}
      >
        {url ? (
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-7 text-muted" aria-hidden />
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-sm font-medium">{t.admin.foto}</span>
        <input
          ref={entrada}
          id={idDoCampo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            e.target.value = ''; // permite escolher o mesmo arquivo de novo
            if (arquivo) troca.mutate(arquivo);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variante="secundario"
            larguraTotal={false}
            carregando={troca.isPending}
            onClick={() => entrada.current?.click()}
          >
            {url ? t.admin.fotoTrocar : t.admin.fotoEscolher}
          </Button>
          {url ? (
            <Button
              type="button"
              variante="fantasma"
              larguraTotal={false}
              disabled={troca.isPending}
              aria-label={t.admin.fotoRemover}
              onClick={() => troca.mutate(null)}
            >
              <Trash2 className="size-5" aria-hidden />
            </Button>
          ) : null}
        </div>
        {troca.isError ? (
          <p role="alert" className="text-sm text-error">
            {mensagemDeErroFoto(troca.error)}
          </p>
        ) : (
          <p role="status" className="text-xs text-muted">
            {troca.isSuccess ? t.admin.fotoEnviada : t.admin.fotoDica}
          </p>
        )}
      </div>
    </div>
  );
}
