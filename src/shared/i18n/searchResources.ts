/** Busca em folha (d23, D33 item 3). pt-BR é a fonte. */
export interface SearchTranslation {
  title: string;
  close: string;
  fieldLabel: string;
  placeholder: string;
  clear: string;
  destinationFilter: string;
  destinations: string;
  suggestions: string;
  listings: string;
  destinationMeta: string;
  results_zero: string;
  results_one: string;
  results_other: string;
  noResults: string;
  noResultsIn: string;
  noResultsIn_prea: string;
  noResultsIn_barrinha: string;
  noResultsHint: string;
  noResultsHintIn: string;
  searchEverywhere: string;
}

export const searchPtBR: SearchTranslation = {
  title: 'Buscar',
  close: 'Fechar busca',
  fieldLabel: 'Buscar experiências, serviços e destinos',
  placeholder: 'Experiências, serviços e destinos',
  clear: 'Limpar busca',
  destinationFilter: 'Filtrar por destino',
  destinations: 'Destinos',
  suggestions: 'Sugestões',
  listings: 'Experiências e serviços',
  destinationMeta: 'Destino · {{tagline}}',
  results_zero: 'Nenhum resultado',
  results_one: '{{count}} resultado',
  results_other: '{{count}} resultados',
  noResults: 'Nada encontrado',
  noResultsIn: 'Nada encontrado em {{name}}',
  noResultsIn_prea: 'Nada encontrado no {{name}}',
  noResultsIn_barrinha: 'Nada encontrado na {{name}}',
  noResultsHint: 'Confira a grafia ou tente outra palavra.',
  noResultsHintIn: 'Confira a grafia ou procure em todos os destinos.',
  searchEverywhere: 'Buscar em todos os destinos',
};
