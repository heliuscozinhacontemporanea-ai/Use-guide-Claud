# Vagas pagas: destaque do plano e patrocinados (pesquisa de 2026-11-28)

**Pergunta do responsável:** com o rodízio diário da D11, se muitos estabelecimentos de um lugar tiverem o plano, só 3 aparecem no topo por dia. Como as plataformas fazem, tanto no destaque de plano quanto nos patrocinados pagos?

**Estado:** decidido em 2026-11-29 (D37 item 20): sorteio a cada visita entre todos os assinantes, "Em destaque" misto e vagas nas abas "Todas" e "Todos". A direção do patrocinado pago (seção 2.2) vale para a proposta da fase F.

---

## 1. Como as referências fazem

### 1.1. Assinatura (plano mensal fixo)

| Plataforma | O que o plano dá | Mexe na posição? |
|---|---|---|
| **Tripadvisor** (Business Advantage) | ferramentas, contato direto, métricas e concorrentes | **Não.** O Tripadvisor diz que a relação comercial "não tem nenhum impacto" na classificação de popularidade, recalculada todo dia. A posição no topo é vendida à parte (Sponsored Placements, por clique) |
| **Booking.com** (Preferred Partner) | selo de polegar e mais visibilidade | **Sim**, em troca de comissão maior (cerca de 3 pontos a mais), só para quem tem bom desempenho e boas notas. Na União Europeia, a lei P2B (Regulamento 2019/1150, art. 5) obriga a explicar quando pagamento influencia a ordem |

### 1.2. Patrocinado pago (anúncio comprado)

| Plataforma | Como cobra | Como escolhe quem aparece |
|---|---|---|
| **Google Ads** | por clique, com orçamento diário | **leilão a cada busca**: lance, qualidade e contexto. Quem gastou o orçamento do dia sai até o dia seguinte |
| **Tripadvisor** (Sponsored Placements) | por clique; hotel por leilão, restaurante por preço fixo de contrato; orçamento mensal | aparece no topo da busca e na página dos concorrentes, só quando bate com o que a pessoa procura |
| **Yelp** | por clique, com orçamento diário e teto mensal | "Sponsored Results" acima e abaixo da lista normal e na página dos concorrentes |
| **iFood** (Anúncios) | por visita à loja, com teto diário (cada valor vale um número de visitas); exige nível 3 do Super iFood | lance mais nota e desempenho da loja; pausa sozinho quando o teto do dia acaba |
| **Mercado Livre** (Product Ads) | por clique | rótulo "Promovido"; posições revistas todo dia, conforme os lances |

**O que se repete:** nenhuma delas reserva o topo por dias inteiros. A vaga é decidida **a cada vez que a lista abre**, e o que limita cada anunciante é o **orçamento** (diário ou mensal), não o dia do sorteio.

### 1.3. O que as pesquisas dizem sobre confiança

* **Marketing Science (UC Riverside e UC Irvine):** num app de compras, as pessoas preferem o resultado normal ao patrocinado **nas primeiras posições**. Mais para baixo, tanto faz. O patrocinado no topo "não é visto como o verdadeiro número 2".
* **eBay (experimento):** quanto mais visível o rótulo "patrocinado", menos cliques ele recebe. Mas **anúncio com selo de qualidade perde menos**. O selo de verificado mais o "Patrocinado" do Use Guide segue essa linha.
* **Stanford (plataforma de busca de restaurantes):** avisar que o resultado é patrocinado **aumentou em 77% as ligações** para o restaurante. O rótulo claro ajuda o anunciante, não atrapalha.
* **Flipkart e Columbia:** em roupas, o patrocinado vendeu mais que o resultado que ele tirou do lugar; em eletrônicos, menos. Num teste curto, **até 1 patrocinado a cada 4 resultados** não mudou o comportamento, mas os autores dizem que o limite ainda não é conhecido.

---

## 2. Recomendação

**Regra que já vale (DESIGN.md §8, "Espaço pago", aprovada na D37):** no máximo 1 vaga paga a cada 6 cartões e nunca duas seguidas. Hoje a D11 põe as 3 vagas juntas no topo, o que essa regra não permite. Por isso as vagas passam a ficar **espaçadas: 1º, 7º e 13º cartão** da lista (a fase A já aplica esse espaçamento).

### 2.1. Destaque do plano "Use Guide Verificado" (o que já existe)

1. **Sorteio a cada visita no lugar do rodízio diário.** As 3 vagas de cada categoria (1º, 7º e 13º cartão) são sorteadas cada vez que a lista abre, entre todos que têm o plano. Num dia, cada assinante aparece no topo na mesma proporção (3 dividido pelo número de assinantes) e ninguém fica o dia inteiro de fora. É o modelo de todas as referências (decisão a cada visita), sem leilão, porque todos pagam o mesmo.
2. **Telas que juntam categorias** ("Todas", "Todos" e o "Em destaque" da Explorar): as mesmas 3 posições espaçadas, alternando as categorias, sorteadas do mesmo jeito.
3. **O parceiro vê quantas vezes apareceu no topo**, nas métricas do plano (transparência, como pede a P2B europeia).
4. **A lista normal continua por nota e avaliações**, e o selo aparece em todo assinante, em qualquer posição.
5. **Se um lugar tiver muitos assinantes por categoria** (por exemplo, mais de 15), cada um aparece pouco. Aí se revê o número de vagas (a configuração já vai até 12) ou o preço. Não precisa decidir agora.

**O que muda no sistema:** o job diário passa a gravar **todos** os assinantes elegíveis de cada lista (hoje grava os 3 do dia), e o app sorteia as 3 vagas a cada abertura. É mudança na D11 (§15.2).

### 2.2. Patrocinado pago (fase F)

1. **Cobrança por visita ao anúncio** (como o iFood), com **teto diário** escolhido pelo parceiro. Acabou o teto do dia, a vaga sai até o dia seguinte. É mais simples de entender que um leilão para negócios pequenos.
2. **Sem leilão no começo:** preço fixo por visita por categoria e destino (como o restaurante no Tripadvisor). O leilão fica para quando houver disputa de verdade.
3. **Onde aparece:** divide as mesmas posições espaçadas com o plano (no máximo 1 vaga paga a cada 6 cartões, nunca duas seguidas, como manda o DESIGN.md), sempre com o rótulo "Patrocinado". Pela pesquisa, o topo é onde o patrocinado mais custa confiança; por isso o pago não ganha posição extra no topo.
4. **Quem pode anunciar:** só anúncio publicado, de estabelecimento verificado e com nota mínima (como o nível do iFood), para o patrocinado não trazer coisa ruim para o topo.
5. **Não usa interesses da pessoa** (v3, §8), só o contexto: categoria, destino, busca.

## 3. Decisões pedidas

1. **Destaque do plano:** sorteio a cada visita (recomendado) ou rodízio diário como hoje.
2. **Patrocinado pago (fase F):** aprovar a direção da seção 2.2 para virar proposta própria quando chegar a fase F.

## 4. Fontes

* Tripadvisor: [Restaurants – ranking](https://www.tripadvisor.com/ForRestaurants/r3998), [Business Advantage](https://tripadvisor.com/BusinessListings), [10-Q 2023 (Sponsored Placements)](https://www.sec.gov/Archives/edgar/data/1526520/000095017023017169/trip-20230331.htm), [lançamento dos Sponsored Placements](https://www.hotelmanagement.net/tech/tripadvisor-launches-sponsored-placements-for-hotels)
* Booking.com: [ferramentas de visibilidade](https://partner.booking.com/node/2195), [Preferred Partner (Little Hotelier)](https://www.littlehotelier.com/blog/get-more-bookings/preferred-partner-program)
* Google Ads: [como funciona o leilão](https://support.google.com/google-ads/answer/6366577), [Ad Rank](https://support.google.com/google-ads/answer/1722122), [orçamento diário](https://support.google.com/google-ads/answer/142918)
* Yelp: [guia de anúncios (LocaliQ)](https://localiq.com/blog/yelp-ads/), [experimento de Harvard](https://dash.harvard.edu/bitstream/1/30013618/1/17-025.pdf)
* iFood: [iFood Ads (Saipos)](https://saipos.com/integracoes/ifood/ifood-ads), [marketing no iFood (Reportei)](https://reportei.com/marketing-no-ifood/)
* Mercado Livre: [documentação do Mercado Ads](https://developers.mercadolivre.com.br/pt-br/introducao-ao-mercado-ads), [Mercado Ads (Mercado Pago)](https://www.mercadopago.com.br/blog/como-anunciar-no-mercado-ads)
* União Europeia: [Regulamento P2B 2019/1150](https://eur-lex.europa.eu/eli/reg/2019/1150/oj/eng), [orientações sobre ranking (resumo)](https://mbkaya.com/it-law-eu-commission-p2b-ranking-transparency-guideline-2020-c-424-01/)
* Pesquisas: [UC Riverside (Marketing Science)](https://business.ucr.edu/news/2023/11/28/online-consumers-shy-away), [Do Sellers Benefit from Sponsored Product Listings?](https://pubsonline.informs.org/doi/epdf/10.1287/mksc.2021.0293), [Columbia: retail media](https://business.columbia.edu/research-brief/online-marketplaces-retail-media), [CESifo wp9886 (experimento no eBay)](https://www.cesifo.org/DocDL/cesifo1_wp9886.pdf), [Stanford GSB (rótulo de patrocinado)](https://www.gsb.stanford.edu/index%2ephp/node/409681)
