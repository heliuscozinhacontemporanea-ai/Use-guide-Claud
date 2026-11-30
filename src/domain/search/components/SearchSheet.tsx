import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useLocalizedRouting } from '../../../shared/hooks/useLocalizedRouting';
import { StackSheet } from '../../../ui/layouts/stack/StackSheet';
import { useChosenDestinationSlug } from '../../guide';
import type { SearchSheetProps } from '../types/search';
import { SearchPanel } from './SearchPanel';

/**
 * Busca em folha de altura cheia (print d23, D33 item 3): sobe da base e o fundo vira cartão, como a
 * folha do Perfil; fecha pelo `<` ou arrastando para baixo. Com um anúncio aberto por cima, a folha
 * desce e guarda o que foi digitado; ao fechar o anúncio, ela volta igual.
 */
export function SearchSheet({ isOpen, onClose, onSelectItem }: SearchSheetProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { destinationPathFor } = useLocalizedRouting();
  const chosenDestination = useChosenDestinationSlug();
  const [query, setQuery] = useState('');
  const [destinationSlug, setDestinationSlug] = useState<string | null>(chosenDestination);
  // Fechada pela pessoa: na próxima abertura começa vazia, no destino escolhido nas abas.
  const fresh = useRef(true);

  useEffect(() => {
    if (!isOpen || !fresh.current) return;
    fresh.current = false;
    setQuery('');
    setDestinationSlug(chosenDestination);
  }, [isOpen, chosenDestination]);

  const close = () => {
    fresh.current = true;
    onClose();
  };

  return (
    <StackSheet
      isOpen={isOpen}
      onClose={close}
      onBack={close}
      labels={{ back: t('search.close'), close: t('search.close'), dialog: t('search.title') }}
      entries={[
        {
          key: 'search',
          title: t('search.title'),
          navBar: true,
          render: () => (
            <SearchPanel
              query={query}
              onQueryChange={setQuery}
              destinationSlug={destinationSlug}
              onDestinationChange={setDestinationSlug}
              onSelectItem={onSelectItem}
              onOpenDestination={(slug) => {
                // A página do destino toma o lugar da busca no histórico: voltar não reabre a busca.
                fresh.current = true;
                navigate(destinationPathFor(slug), { replace: true });
              }}
            />
          ),
        },
      ]}
    />
  );
}
