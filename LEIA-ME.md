# Gestão Fábrica de Gelo

Sistema web para o fechamento de caixa diário, semanal e mensal: pedidos (entrega/retirada), contas a receber (fiado), cobrança por WhatsApp, despesas e relatórios.
Funciona no navegador do computador e do celular. Não precisa instalar nada.

## Testar agora (modo demonstração)

Abra o `index.html` no navegador. Sem o Supabase configurado, o sistema roda em **modo demonstração**: os dados ficam salvos só naquele navegador.
Dá pra usar normalmente pra testar. Depois, em **Menu > Baixar backup**, você gera um arquivo e importa no sistema online.

## Colocar online (computador e celular com os mesmos dados)

### 1. Banco de dados: Supabase (grátis)
1. Crie uma conta em https://supabase.com e clique em **New project**. Escolha a região **South America (São Paulo)** e guarde a senha do banco.
2. No menu, abra **SQL Editor > New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. **Crie o login único:** vá em **Authentication > Users > Add user > Create new user**, informe e-mail e senha e marque *Auto Confirm User*.
4. **IMPORTANTE (segurança):** vá em **Authentication > Sign In / Providers** e **desative "Allow new users to sign up"**.
   Assim ninguém consegue criar conta sozinho, só existe o login que você criou.
5. Abra **Project Settings > API** e copie a **Project URL** e a chave **anon / publishable**.

### 2. Configurar o app
Abra `js/config.js` e cole os dois valores:
```js
SUPABASE_URL: "https://xxxx.supabase.co",
SUPABASE_ANON_KEY: "eyJ...",
EMPRESA: "Nome da sua fábrica"
```
> Use só a chave **anon/publishable**. Ela pode ficar pública porque quem protege os dados é o login e as regras do banco.
> **Nunca** coloque a chave `service_role` / `secret`.

### 3. Hospedar no GitHub Pages (grátis)
1. Crie um repositório no GitHub (ex.: `gestao-gelo`) e envie todos os arquivos desta pasta.
2. No repositório, vá em **Settings > Pages > Source: Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)`, e salve.
3. Em 1 ou 2 minutos o link fica pronto: `https://SEU-USUARIO.github.io/gestao-gelo/`

### 4. No celular
Abra o link no Chrome, toque nos 3 pontinhos e depois em **Adicionar à tela inicial**. O sistema vira um ícone, como um aplicativo.

## Logo da Gelo Vitória
Salve a logo como **`img/logo.png`** (de preferência quadrada, fundo branco ou transparente).
Ela aparece no menu, no login e na tela de carregamento. Enquanto não houver logo, o sistema usa um ícone de floco de gelo.

## Como usar no dia a dia
- **Preços por cliente:** em **Clientes > Editar / preços**, cada cliente tem sua tabela de preços por produto.
  O **Cliente Porta** (quem retira na hora no balcão) já vem cadastrado: defina nele o preço fixo de balcão.
  Entrega e retirada têm o mesmo preço.
- **Novo pedido:** escolha o cliente e os preços aparecem sozinhos. Depois informe a quantidade e a forma de pagamento.
  O Cliente Porta já começa como **Retirada** e os outros como **Entrega**. Na entrega, escolha o **motorista** e o **veículo**
  (o veículo padrão do motorista é preenchido automaticamente).
  À vista já entra como recebido. **A prazo** calcula o vencimento sozinho pelo prazo do cliente.
- **Motoristas e veículos:** cadastre os motoristas (com veículo padrão) e os carros pela placa.
  A tela mostra quantas entregas e quanto em valor cada motorista e cada carro levaram no período.
- **A receber:** mostra quem deve e quem está atrasado. O botão **WhatsApp** abre a cobrança já escrita.
  **Receber** abate o valor dos pedidos mais antigos primeiro.
- **Clientes > (cliente) > Lançar dívida antiga:** para cadastrar o que já deviam antes do sistema. Esse valor não conta como venda.
- **Pagamento padrão do cliente:** no cadastro do cliente, defina a forma (Dinheiro, Pix, Cartão ou A prazo) e o prazo em dias.
  Todo pedido dele já vem preenchido, e o vencimento é calculado sozinho.
- **Clientes, filtros de situação:** *Inadimplentes* (prazo vencido), *Em aberto* (devendo, mas no prazo), *Com crédito* (pagou a mais)
  e *Sem pedir há 15+ dias*.
- **Comprovante (impressora térmica):** no pedido, use **Imprimir comprovante**, ou marque "Imprimir comprovante ao salvar" no Novo pedido.
  A largura da bobina (80 mm ou 58 mm) fica em **Menu**. Cada pedido tem um número (nº 00001, 00002…).
- **Relatório de rota (A4):** em **Motoristas e veículos > Relatório de rota** (ou em Pedidos > Rota do dia).
  Escolha a data e o motorista, ou "Todos" para uma folha por motorista. Traz carregamento, endereços, valor a cobrar, débito anterior,
  coluna de assinatura, KM, horários e prestação de contas.
- **Resumo para WhatsApp:** em **Fechamento > 💬 Resumo WhatsApp**. Escolha o período (dia, semana ou mês) e use
  **Copiar texto** ou **Abrir no WhatsApp**. Sai no mesmo formato do resumo mensal: por cliente, recebimentos por forma,
  total de gelos e despesas.
- **Bonificação e Doação:** formas de pagamento do pedido para mercadoria entregue sem cobrança. O pedido fica registrado
  com o valor de tabela do cliente, mas não vira dívida nem entra em "Vendas" (aparece à parte no Fechamento e no resumo).
- **Entre fábricas:** registra o que foi levado da Gelo Vitória para a Fábrica Mesquita e vice-versa (gelo, pacotes de
  embalagem etc.). A tela mostra o saldo de cada item: quem está devendo para quem. O nome da outra fábrica fica em
  `js/config.js` (`OUTRA_FABRICA`).
- **Caixa e despesas:** combustível, energia, salários, retiradas dos sócios, troco inicial etc.
- **Fechamento:** escolha Hoje, Semana, Mês ou datas específicas. A linha **Dinheiro** mostra quanto deve haver na gaveta. Botão **Imprimir**.
- **Exportar Excel:** disponível em Pedidos, A receber, Clientes e Caixa.
- **Backup:** em Menu, baixe um arquivo de segurança de vez em quando. O Supabase também guarda os dados.

## Impressora térmica: dicas
- Instale o driver da impressora no Windows e deixe-a como **impressora padrão** no computador do balcão.
- Na primeira impressão, em "Mais configurações", escolha o tamanho do papel da bobina (80 mm), **margens: nenhuma**
  e desmarque "Cabeçalhos e rodapés". O Chrome lembra essas opções.
- **Imprimir sem abrir a janela:** crie um atalho do Chrome com `--kiosk-printing` no final do destino
  (ex.: `"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing https://SEU-LINK`).
  Abrindo o sistema por esse atalho, o comprovante sai direto na impressora padrão.

## Estrutura
```
index.html            página principal
css/style.css         visual (computador e celular)
js/config.js          configuração (Supabase)
js/db.js              acesso ao banco (Supabase ou demonstração)
js/app.js             telas e regras
supabase/schema.sql   criação das tabelas e da segurança
```
