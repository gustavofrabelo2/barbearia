import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children'> {
  erro?: string;
  /** Texto ao lado da caixa (clicar nele também marca). */
  children: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({ erro, children, ref, id, ...resto }: Props) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idErro = `${idCampo}-erro`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={idCampo} className="flex cursor-pointer items-start gap-3">
        <input
          ref={ref}
          id={idCampo}
          type="checkbox"
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? idErro : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
          {...resto}
        />
        <span className="text-sm">{children}</span>
      </label>
      {erro ? (
        <p id={idErro} className="pl-8 text-sm text-error">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
