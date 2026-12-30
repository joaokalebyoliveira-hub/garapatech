# GarapaTECH

Loja virtual de eletrônicos e assistência técnica. O projeto está em reestruturação para operar com catálogo centralizado, API serverless e persistência segura de pedidos.

## Estrutura

- `index.html` e `index.js`: interface da loja, catálogo, busca e carrinho.
- `lib/catalog.js`: catálogo oficial usado pelo backend.
- `api/products.js`: endpoint público de leitura do catálogo.
- `api/orders.js`: valida e registra pedidos no servidor.
- `api/health.js`: diagnóstico de configuração sem revelar segredos.
- `database/schema.sql`: tabelas e função transacional de pedidos.
- `docs/IMPLEMENTACAO.md`: configuração, segurança e pendências.

## Estado atual

- O catálogo e o carrinho funcionam no navegador.
- O backend calcula os preços com base no catálogo do servidor.
- O pedido é gravado atomicamente quando o Supabase dedicado está configurado.
- A criação do pedido ainda não inicia nem confirma pagamento.
- A autenticação de clientes ainda não está implementada.
- A página antiga de pagamento foi removida porque usava dados fictícios, credenciais de teste embutidas e confirmação de pagamento simulada.

## Configuração necessária

1. Criar uma organização Supabase exclusiva da GarapaTECH.
2. Criar o projeto nessa organização, preferencialmente na região São Paulo (`sa-east-1`).
3. Aplicar `database/schema.sql` somente nesse projeto.
4. Configurar `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` como variáveis secretas no ambiente Preview da Vercel.
5. Integrar Mercado Pago com criação de pagamento no backend, webhook autenticado e atualização idempotente do status.
6. Implementar Supabase Auth antes de disponibilizar a área do cliente.

Execute `npm test` para rodar os testes da API de pedidos. Consulte `docs/IMPLEMENTACAO.md` antes de configurar o ambiente. Nunca reutilize o projeto Supabase da barbearia e nunca exponha a chave `service_role` no navegador.
