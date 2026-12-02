import { MapPinOff } from 'lucide-react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { classesDoBotao } from '@/components/ui/estilos';
import { t } from '@/strings/pt-BR';

export default function NaoEncontrada() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <EmptyState
        icone={MapPinOff}
        titulo={t.erros.paginaNaoEncontradaTitulo}
        texto={t.erros.paginaNaoEncontradaTexto}
      >
        <Link to="/" className={classesDoBotao('primario', false)}>
          {t.erros.voltarAoInicio}
        </Link>
      </EmptyState>
    </div>
  );
}
