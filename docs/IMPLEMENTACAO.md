# Plano de implementação GarapaTECH

## Decisões
- Loja virtual real.
- Reestruturação completa em etapas.
- A branch `feat/commerce-restructure` é a área de desenvolvimento; a branch `main` permanece protegida até a revisão e aprovação.

## Primeira entrega técnica
- Catálogo centralizado em `lib/catalog.js`.
- API pública de leitura em `GET /api/products`.
- Diagnóstico sem exposição de segredos em `GET /api/health`.
- Criação de pedido com validação de produtos e preços no servidor em `POST /api/orders`.
- Gravação atômica de pedido e itens via função PostgreSQL `create_store_order`.
- Esquema inicial em `database/schema.sql`, com RLS habilitado e sem políticas públicas.
- Modelo de variáveis em `.env.example`.

## Configuração ainda necessária
1. Criar/selecionar um projeto Supabase exclusivo da GarapaTECH.
2. Aplicar o esquema SQL nesse projeto, incluindo a função transacional `create_store_order`.
3. Configurar `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` como variáveis secretas na Vercel.
4. Configurar credenciais de teste do Mercado Pago antes de habilitar pagamentos.
5. Validar o checkout e a gravação transacional em ambiente de teste. O navegador nunca recebe a chave administrativa.

## Revisão de experiência e segurança
- Dados restaurados do carrinho são tratados como entrada não confiável: apenas ID e quantidade são recuperados; nome, imagem e preço vêm novamente do catálogo oficial.
- Conteúdo do catálogo é escapado antes de ser inserido no HTML, reduzindo risco de XSS.
- A função SQL usa SECURITY INVOKER; não eleva privilégios desnecessariamente.
- O formulário de contato abre uma conversa no WhatsApp e não exibe confirmação falsa de envio.
- A área do cliente não simula mais um login bem-sucedido; autenticação real ainda depende de Supabase Auth.
- A antiga página pagamento.html foi removida: coletava dados de cartão no navegador, enviava um token fixo para localhost e permitia exibir confirmação sem validar pagamento.

## Segurança
- Nunca colocar service role, access token ou segredo de webhook no JavaScript do navegador.
- O total do pedido é calculado no servidor com base no catálogo.
- A criação do pedido não significa que o pagamento foi aprovado.
- O estado `paid` só poderá ser definido após confirmação autenticada do provedor de pagamento.
- Não usar CPF, token de cartão ou dados de cartão fictícios em transações.
