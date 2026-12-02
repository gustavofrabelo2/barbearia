import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';

import { juntarClasses } from '@/lib/classes';
import { t } from '@/strings/pt-BR';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
  erro?: string;
  /** Campo de senha com botão de mostrar/ocultar. */
  senha?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ rotulo, erro, senha = false, id, className, type, ref, ...resto }: Props) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idErro = `${idCampo}-erro`;
  const [visivel, setVisivel] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium">
        {rotulo}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={idCampo}
          type={senha ? (visivel ? 'text' : 'password') : type}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? idErro : undefined}
          // text-base (16px) evita o zoom automático do iPhone ao tocar no campo.
          className={juntarClasses(
            'min-h-12 w-full rounded-md border bg-surface-alt px-4 text-base text-fg placeholder:text-muted',
            erro ? 'border-error' : 'border-border',
            senha && 'pr-12',
            className,
          )}
          {...resto}
        />
        {senha ? (
          <button
            type="button"
            onClick={() => setVisivel((atual) => !atual)}
            aria-label={visivel ? t.comum.ocultarSenha : t.comum.mostrarSenha}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-md text-muted hover:text-fg"
          >
            {visivel ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        ) : null}
      </div>
      {erro ? (
        <p id={idErro} className="text-sm text-error">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
