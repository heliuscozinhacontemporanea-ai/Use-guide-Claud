# Testes com o Stripe em modo de teste (2026-12-23)

Pedido do responsável: compras com cartão e Pix, cancelamentos, cadastros e erros do Stripe, com chave de teste. Tudo rodou no app local, com emuladores e a conta de teste do Stripe (`livemode: false`). Nada tocou a produção.

## 1. O que foi testado

| Parte | Resultado | Observação |
|---|---|---|
| Cadastros: parceiro, estabelecimento, verificação, termos e conta que recebe | 23 de 23 | inclui CNPJ inválido, parceiro que tenta se aprovar e outra pessoa abrindo a conta de recebimento |
| Compra de ingressos: cartão, cartão recusado, 3D Secure, Pix, Pix vencido, estoque, preço mandado pelo cliente | 27 de 30 | 2 falhas eram do roteiro (lote já ocupado por um teste anterior) e 1 é a regra 4 da D52 funcionando |
| Cancelamentos de ingresso: comprador, parceiro, data adiada, multa e banco que recusa o reembolso | 23 de 24 | a falha virou o conserto H; repetido depois, 3 de 3 |
| Reservas de serviço: cartão, Pix, políticas, multa | 24 de 24 | inclui duplo toque, vaga que volta e 50% da política moderada |
| Plano do parceiro: assinatura, Pix, troca, cancelar, retomar | 15 de 16 | a falha era a página do cartão no Stripe sem configuração; criada, o reteste passou |
| Contestação no banco, ganha e perdida | passou depois do conserto G | antes, a contestação que chegava cedo se perdia |
| Stripe fora do ar e sem chave configurada | 14 de 14 | o app continua no ar e responde 503 com código |

## 2. Erros achados e consertados

| | O que acontecia | Como ficou |
|---|---|---|
| A | campo vazio derrubava a gravação no Firestore | o servidor ignora campo indefinido |
| B | o ambiente local não calculava as taxas | o emulador recebe as taxas do `.env.example` |
| C | dois toques em "Pagar" criavam dois pedidos e prendiam dois ingressos | a segunda tentativa devolve o mesmo pedido |
| D | erro no Pix do plano aparecia como erro interno | recusa com código próprio e aviso em cada idioma |
| E | conta de recebimento recém-criada aparecia como desativada | aparece como cadastro incompleto; desativada, só quando o Stripe recusa |
| F | Stripe fora do ar virava erro 500 | 503 "O pagamento está indisponível agora" |
| G | contestação que chegava antes da confirmação do pagamento se perdia | é aplicada quando a compra confirma |
| H | reembolso recusado pelo banco dias depois continuava como feito | passa a constar como falho |

## 3. O que foi simulado e o que não foi testado

* **Simulado:** o Stripe exige captcha e selfie para liberar uma conta brasileira. Um arquivo só do teste, fora do repositório, fez as contas dos parceiros parecerem prontas para vender.
* **Não testado:** transferência real para a conta de um parceiro liberada; o formulário de cartão dentro da tela, porque a rede deste ambiente não deixa a página do Stripe carregar (as cobranças foram confirmadas pela API); o cadastro do parceiro na página do Stripe, por causa do captcha.
* Para fechar esses três pontos, alguém precisa fazer um cadastro de parceiro à mão, com dados de teste, e uma compra com o cartão de teste no navegador.

## 4. O que falta na conta do Stripe

1. **Aviso de pagamento (webhook) de produção:** não existe nenhum cadastrado. Sem ele, nenhuma compra real é confirmada.
2. **Nome que o comprador vê:** a conta aparece como "Restaurante Helius", e a fatura mostra `RESTAURANTE HELIUS`. Precisa mudar para Use Guide.
3. **Pix:** foi ligado só no modo de teste. No modo real, precisa ser ligado quando a conta for liberada.

## 5. O que ficou na conta de teste

Cobranças, reembolsos e contestações de teste, uma assinatura, uma configuração da página do cartão e cinco contas de parceiro de teste. Não afetam o modo real.
