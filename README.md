# ScoobyShop

Aplicação web para uma loja de produtos para pets e agendamento de serviços de banho e tosa. O sistema possui cadastro e autenticação de tutores, área administrativa, gestão de pets, produtos, pedidos, atendimentos e integração de pagamento com o Mercado Pago.

## Tecnologias utilizadas

- **Frontend:** Angular
- **Backend:** ASP.NET Core com .NET 10
- **Banco de dados:** PostgreSQL em produção e SQLite para execução local
- **Autenticação:** tokens JWT e controle de acesso por perfil
- **Atualizações em tempo real:** SignalR para os atendimentos
- **Pagamentos:** Mercado Pago Checkout Pro
- **Documentação da API:** OpenAPI, disponível somente para administradores

## Estrutura do projeto

~~~text
frontend/                 Aplicação Angular
backend/ScoobyShop.Api/   API ASP.NET Core
scripts/                  Scripts de build e publicação
~~~

## Pré-requisitos

- .NET SDK 10
- Node.js e npm
- Uma conta PostgreSQL para produção, caso não seja usado o SQLite local

## Como executar localmente

Clone o repositório e entre na pasta do projeto:

~~~powershell
git clone https://github.com/wendelandradd13-cyber/projeto.git
cd projeto
~~~

Em um terminal, inicie a API:

~~~powershell
dotnet run --project backend/ScoobyShop.Api -p:UseAppHost=false
~~~

Em outro terminal, instale as dependências e inicie o frontend:

~~~powershell
cd frontend
npm.cmd install
npm.cmd start
~~~

Acesse http://localhost:4200/. O proxy do Angular encaminha as requisições /api e /hubs para a API em http://localhost:5080.

Sem uma connection string configurada, a API usa o arquivo local shop.db. Em produção, configure a variável ConnectionStrings__Shop com a URL do PostgreSQL.

## Variáveis de ambiente

Para executar a aplicação com todos os recursos, configure:

| Variável | Finalidade |
| --- | --- |
| ASPNETCORE_ENVIRONMENT | Ambiente de execução da aplicação |
| ConnectionStrings__Shop | Connection string do banco PostgreSQL |
| Jwt__Key | Chave com pelo menos 32 caracteres para assinar os tokens JWT |
| Cors__Origins__0 | Origem autorizada do frontend |
| MercadoPago__AccessToken | Access Token privado usado pela API do Mercado Pago |
| Seed__AdminEmail | E-mail inicial da conta administrativa |
| Seed__AdminPassword | Senha inicial da conta administrativa |

Nunca publique tokens, senhas ou connection strings no repositório. O Access Token do Mercado Pago deve permanecer somente no backend.

## Funcionalidades

- Cadastro, login, recuperação e alteração de senha.
- Cadastro, edição e exclusão dos pets do tutor.
- Consulta de produtos e serviços.
- Carrinho e criação de pedidos.
- Pagamento de pedidos pelo Mercado Pago.
- Agendamento de banho e tosa.
- Acompanhamento das etapas do atendimento.
- Troca de mensagens entre tutor e equipe.
- Envio e consulta de fotos do atendimento.
- Avaliação, cancelamento e reagendamento.
- Gestão administrativa de produtos, estoque e atendimentos.

## Principais endpoints da API

Todos os endpoints abaixo usam o prefixo /api. Os endpoints protegidos exigem um token JWT no cabeçalho Authorization: Bearer <token>.

### Autenticação

- POST /api/register — cadastra um tutor.
- POST /api/login — autentica um usuário e retorna o token JWT.
- GET /api/me — retorna os dados do usuário autenticado.
- POST /api/forgot-password — inicia a recuperação de senha.
- POST /api/reset-password — redefine a senha.
- POST /api/change-password — altera a senha do usuário autenticado.

### Produtos e pedidos

- GET /api/produtos — lista os produtos disponíveis.
- POST /api/produtos — cria um produto; exclusivo para administradores.
- PUT /api/produtos/{id} — atualiza um produto; exclusivo para administradores.
- DELETE /api/produtos/{id} — remove um produto; exclusivo para administradores.
- GET /api/pedidos — lista os pedidos do usuário; administradores podem consultar todos.
- POST /api/pedidos — cria um pedido.
- POST /api/pedidos/{id}/cancelamento — cancela um pedido autorizado.
- POST /api/pagamentos/mercadopago — cria a preferência de pagamento no Mercado Pago.

### Pets e atendimentos

- GET /api/pets — lista os pets do usuário autenticado.
- POST /api/pets — cadastra um pet.
- PUT /api/pets/{id} — atualiza um pet.
- DELETE /api/pets/{id} — remove um pet.
- GET /api/servicos — lista os serviços disponíveis.
- GET /api/atendimentos — lista os atendimentos permitidos ao usuário.
- POST /api/atendimentos — agenda um atendimento.
- PUT /api/atendimentos/{id}/etapa — atualiza a etapa; exclusivo para administradores.
- POST /api/atendimentos/{id}/mensagens — envia uma mensagem no atendimento.
- POST /api/atendimentos/{id}/observacoes — registra uma observação; exclusivo para administradores.
- POST /api/atendimentos/{id}/cancelamento — cancela um atendimento.
- PUT /api/atendimentos/{id}/horario — reagenda um atendimento.
- POST /api/atendimentos/{id}/avaliacao — registra uma avaliação.

## Regras de negócio

- Um tutor só pode consultar e alterar seus próprios pets, pedidos e atendimentos.
- Operações protegidas exigem autenticação por JWT.
- Apenas administradores podem alterar etapas, registrar observações e gerenciar produtos.
- O estoque é conferido e atualizado durante a criação e o cancelamento de pedidos.
- Um produto que já foi vendido não pode ser excluído.
- Um pet com histórico de atendimentos não pode ser excluído.
- O pagamento é iniciado no Mercado Pago após a criação do pedido.

## Build e publicação

Para gerar o pacote de produção:

~~~powershell
./scripts/publish.ps1
~~~

O pacote será criado em dist/production. Antes de iniciar a aplicação publicada, configure as variáveis de ambiente necessárias.

## Verificação da API

O endpoint de saúde pode ser usado para verificar se a aplicação está funcionando:

~~~text
GET /health
~~~

Uma resposta válida retorna o status HTTP 200 com o conteúdo {"status":"ok"}.

