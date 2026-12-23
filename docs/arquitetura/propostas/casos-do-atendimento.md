# Casos do atendimento: o que pode ser relatado e como se resolve

> 2026-12-23 · Aprovado pelo responsável no mesmo dia, menos a decisão 5 da §7 (recibo e nota fiscal), que está em aberto. Publicado em 2026-12-23, no PR #56 (D54).
> Usa os papéis, alçadas e prazos já aprovados no console (D44, [`painel-admin.md`](painel-admin.md) §4.6 e §5.1).
> Telas: [`3-caso-resolvido.png`](codigo-da-compra/3-caso-resolvido.png). Fluxos: [`07`](../fluxogramas/07-atendimento-no-console.md) e [`08`](../fluxogramas/08-ingresso-nao-aparece.md).

## 1. Como todo caso anda

1. **O app tenta resolver primeiro.** A pessoa abre a compra, toca em "Pedir ajuda" e escolhe o assunto. O app procura a causa nos dados da compra e oferece o botão que resolve.
2. **Se não resolver, vira atendimento** com protocolo `AT-`, já ligado à compra `UG-`.
3. **A equipe abre o caso com a causa à vista** ("O que o sistema encontrou"), a ficha da compra e a resposta pronta.
4. **Saídas possíveis:** orientação; correção técnica; reembolso integral ou parcial; não procede; multa ao parceiro. Só a "orientação" é nova. As outras já estão na D14 e na D16.
5. **Os dois lados são avisados**, e o caso reabre se a pessoa responder em até 7 dias.

A causa automática não decide nada: mostra o fato, e quem decide é a pessoa da equipe.

## 2. Exemplo completo: o ingresso 2 não aparece

Quem compra 3 ingressos digita o nome de cada titular, **mas os 3 ingressos ficam na conta de quem comprou** até serem transferidos (D21). A tela de compra pedia o e-mail de cada titular e dizia "E-mail para receber os ingressos", só que o app não envia e-mail, e era natural achar que o ingresso já tinha ido (B131). Os dois campos saíram no PR #56.

| O que o sistema encontra | O que o app ou a equipe faz |
|---|---|
| Nunca foi transferido | botão "Transferir ingresso 2", pelo @ ou por link |
| Passou do prazo (fim das vendas da data ou 2 h antes do início, o que vier por último) ou o evento não permite | quem comprou mostra os QR Codes na entrada |
| Link vencido (vale 30 min) | criar outro link |
| Link valendo | a outra pessoa precisa abrir e aceitar |
| Já está com outro @ | mostra qual @ recebeu; muitas vezes a pessoa entrou com outra conta |
| Foi para o @ errado | a equipe pede pelo app a devolução e uma resposta, com prazo de 12, 24 ou 48 h, sem mostrar dados de ninguém. Sem uma coisa nem outra, o caso sobe para o Líder do atendimento, que pode devolver o ingresso a quem comprou |
| Pagamento não confirmado | mostra se está confirmando, se foi recusado ou se o valor já voltou |
| Compra cancelada ou reembolsada | mostra quando e quanto voltou |
| Os dados não batem | falha nossa: Operação técnica corrige; sem solução antes do evento, reembolso integral, com a taxa de serviço, sem multa ao parceiro, e a causa vai para a Operação técnica |

**Prevenir é melhor:** a compra não pede mais e-mail e diz que os ingressos estão com quem comprou e como transferir.

## 3. Comprador

**App** quer dizer que a pessoa resolve sozinha. O atendimento só entra se isso não bastar.

| | O que a pessoa relata | O que o sistema mostra | Como se resolve | Quem |
|---|---|---|---|---|
| C1 | Ingresso não aparece | seção 2 | seção 2 | App → Atendimento 1 |
| C2 | Paguei e a compra não aparece | situação do pagamento no Stripe | confirmando: a tela se atualiza; chegou depois do prazo: devolução automática (PR #56) | App → Atendimento 2 |
| C3 | Cobrança em dobro ou que não reconheço | compras com o mesmo valor e data, e o número de cada uma | duas compras: cancela uma pela regra; não reconhece: mostra a que compra se refere; suspeita de fraude: Confiança | Atendimento 1 → Confiança |
| C4 | Quero cancelar | quanto volta hoje e até quando | cancela no app; fora da regra, a compra continua valendo | App |
| C5 | Meu reembolso não chegou | data, valor e situação do reembolso | já saiu: depende do banco ou da fatura; travado: vira C6 | App → Atendimento 1 → Analista financeiro |
| C6 | Reembolso recusado (o sistema abre o caso) | o motivo do Stripe | tenta de novo com segurança; não deu, outra forma de devolver | Analista financeiro → Aprovador financeiro |
| C7 | Transferi para a pessoa errada | com quem está e se já foi usado | quem recebeu devolve no app; a equipe pede a devolução e uma resposta, com prazo; sem elas, devolução manual | App → Atendimento 1 → Líder do atendimento |
| C8 | Mudaram a data ou o local | o que mudou, quando e se a pessoa foi avisada | reembolso integral em até 7 dias do aviso; mudou sem aviso: reclamação | App → Atendimento 1 |
| C9 | Nome errado | o nome e se ainda dá para trocar | reserva: troca uma vez, até 24 h antes; ingresso: transferir para a pessoa certa | App → Atendimento 1 |
| C10 | O parceiro não responde | contatos e última resposta | a equipe cobra o parceiro, com prazo de 12, 24 ou 48 h | Atendimento 1 → Parcerias |
| C11 | Fui barrado na entrada, ou o QR não lê | leituras do ingresso, com hora e motivo | na hora: código de segurança ou troca do QR; depois: reclamação | App → Atendimento 1 |
| C12 | O prestador não veio | se tocou em "Cheguei", quando e onde | 2 h para o prestador responder; admitiu ou calou: reembolso integral e multa automáticos; discordou: a equipe decide | App → Atendimento 2 |
| C13 | Disseram que eu não fui | "Cheguei", espera e horário | a equipe compara os registros e decide | Atendimento 2 |
| C14 | Não aconteceu, foi diferente ou inseguro | entradas do dia, outras reclamações e o anúncio na data da compra | reembolso integral, parcial ou não procede, em até 5 dias; o repasse fica retido | Atendimento 1 → alçada |
| C15 | Acidente ou risco à segurança | outras ocorrências do parceiro | prioridade máxima; pode suspender a oferta | Analista de confiança → Responsável |
| C16 | Esqueci um objeto | contato do parceiro | orientação e contato pelo app | Atendimento 1 |
| C17 | Preciso de recibo ou nota fiscal | valor, data e quem vendeu | **falta definir** quem emite (ver com o contador) | Analista financeiro |
| C18 | Perdi o acesso à conta | só se a conta existe e como ela entra, sem revelar dados | recuperação feita pela própria pessoa; a equipe nunca troca e-mail nem senha (AGENTS §7.11) | App → Atendimento 2 |
| C19 | Quero meus dados ou excluir a conta | o pedido e o prazo | exclusão no app; o resto em até 15 dias | App → Privacidade |
| C20 | Golpe, anúncio falso ou alguém pediu meu código | sinais do anúncio e da conta | bloqueio, investigação e troca do QR | Analista de confiança → Jurídico |

## 4. Parceiro

| | O que relata | O que o sistema mostra | Como se resolve | Quem |
|---|---|---|---|---|
| P1 | Meu repasse não chegou | o motivo exato: 48 h não passaram, reclamação, falta de prova do serviço, dívida, contestação ou conta incompleta no Stripe | mostra o que falta; falha no envio vai para o financeiro | App → Atendimento 1 → Analista financeiro |
| P2 | Comprador sem código ou que não apareceu | horário, "Cheguei" e espera | os botões da própria reserva | App |
| P3 | Preciso cancelar por força maior | vendas afetadas, reembolso e multa | declara com prova; aceita: sem multa | Parcerias → alçada |
| P4 | Não concordo com a multa ou a dívida | qual cancelamento a gerou e quais compras `UG-` | a prova é analisada; perdão conforme a alçada | Analista financeiro → Aprovador |
| P5 | Fui bloqueado para vender | dívida vencida, documento pendente ou suspensão | paga a dívida, completa o documento ou recorre | App → Parcerias |
| P6 | Um comprador contestou no cartão | prazo do Stripe, entrada registrada e conversa | com prova de entrada, o Use Guide contesta e arca se perder; sem prova, vira dívida | Analista financeiro |
| P7 | O comprador danificou o equipamento | reserva, horários e termo aceito | **hoje fora do app**: não há caução | Parcerias |
| P8 | Avaliação injusta | se a experiência foi verificada | responde ou denuncia; só sai se quebrar as regras, nunca por ser negativa | Moderação |
| P9 | Meu cadastro está parado | o que falta e desde quando | análise dos documentos | Analista de confiança |
| P10 | Cancelei uma data por engano | reembolsos já feitos | reembolso não se desfaz; cria outra data e avisa quem comprou | Parcerias |

O que a equipe abre sozinha (contestação, diferença na conciliação, sinal de fraude, incidente e pedido de autoridade) já está na D44, §5.1.

## 5. Três olhares

| | O que melhora | O que pode dar errado | Como tratamos |
|---|---|---|---|
| **Comprador** | resolve na hora, sem procurar número nem contar a história de novo | o app apontar a causa errada e a pessoa ficar sem saída | "Falar com o atendimento" fica sempre visível ao lado da solução |
| **Parceiro** | vê o mesmo número e o motivo do repasse retido | reclamação falsa segurar o dinheiro dele | só retém reclamação com motivo, por até 5 dias; o parceiro é avisado e pode responder |
| **Dono do projeto** | menos atendimento, decisões iguais para casos iguais e tudo registrado | reembolso demais, ou atendimento caro para poucas vendas | alçadas, segunda pessoa acima do limite e a lista de causas mostrando o que corrigir no app |

## 6. O que faltava para isso funcionar

| O que faltava | Situação |
|---|---|
| "Pedir ajuda" na compra. Hoje, antes do início do serviço, só há e-mail e WhatsApp, e "Relatar problema" só abre depois | no PR #56 |
| Busca pelo número e ficha da compra | no PR #56 |
| Causa automática de C1, C2, C5 e P1, os casos em que o sistema já tem a resposta inteira | no PR #56 |
| Saída "orientação", sem dinheiro | no PR #56 |
| Foto na reclamação. O Airbnb pede fotos, vídeos ou a confirmação do anfitrião como prova, em até 72 h ([ajuda do Airbnb](https://www.airbnb.com/help/article/2868)); a nossa aceita só texto | depois, com decisão própria |

## 7. Decisões do responsável (2026-12-23)

1. **Lista de casos e soluções** (C1 a C20 e P1 a P10) e a causa automática. **Aprovado.** Os casos sem causa automática abrem o atendimento e seguem pela equipe; os que usam telas de fases futuras do console (Financeiro, Confiança, Parceiros) são resolvidos pela fila da área até lá.
2. **E-mails na compra (B131).** **Aprovado:** os dois campos saíram. O nome de cada titular continua, e a compra usa o e-mail da conta.
3. **Ingresso transferido para a pessoa errada que não devolve.** **Decidido:** a equipe pede a devolução e uma resposta de quem recebeu. Sem devolução nem resposta no prazo, o caso sobe para quem tem permissão de devolver manualmente.
   Como ficou no código: prazo de 12, 24 ou 48 h, sempre até 1 h antes do início (30 min quando falta pouco); a permissão `ticket.returnManually` é do Líder do atendimento e do Responsável; quem devolve não é quem pediu, salvo quando só uma pessoa tem o papel (aí vale a segunda etapa nova, marcada na Auditoria); o motivo vem de uma lista fechada; os dois lados são avisados. Se quem recebeu responder, o caso volta para quem pediu, que decide se passa adiante. Conta invadida continua indo para a Confiança.
4. **Falha do app sem solução antes do evento.** **Decidido:** reembolso integral, com a taxa de serviço, sem multa ao parceiro, a vaga volta à venda, e a causa vai para a Operação técnica corrigir.
5. **Recibo ou nota fiscal (C17).** **Em aberto:** definir com o contador quem emite. Sem isso, o atendimento não tem resposta certa.
