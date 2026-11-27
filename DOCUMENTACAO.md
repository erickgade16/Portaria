# Portaria — Documentação do projeto

Sistema de controle de encomendas para portaria de condomínio. Três partes:

| Parte | Tecnologia | Pasta | Quem usa |
|---|---|---|---|
| API | .NET 8, EF Core, SQL Server, JWT | `Portaria.API` + camadas | Site e app |
| Site (painel) | React 19 + Vite + MUI | `Front\portaria-front` | SuperAdmin, Administrador, Porteiro |
| App do morador | Expo (React Native) | `Mobile\portaria-morador` | Morador |

> `Mobile\codigo` é uma cópia (espelho) do app. A pasta que roda é `Mobile\portaria-morador`.

---

## 1. Como rodar (resumo)

Precisa de: **Visual Studio 2022+ (ou .NET 8 SDK)**, **SQL Server** (LocalDB/Express), **Node 20+**.

### 1.1 API
1. Abra `Portaria.slnx` no Visual Studio. Projeto de inicialização: **Portaria.API**, perfil **https**.
2. Banco: a connection string está em `Portaria.API\appsettings.json` (`DefaultConnection`, padrão `Server=localhost;Database=PortariaDb;Trusted_Connection=True;`). Ajuste se seu SQL Server for outro (ex.: `localhost\SQLEXPRESS`).
3. Crie/atualize o banco: no **Package Manager Console** (projeto padrão `Portaria.Infrastructure`, inicialização `Portaria.API`):
   ```
   Update-Database
   ```
4. Rode (F5). Swagger abre em `https://localhost:7232/swagger`.
5. **Primeiro usuário (SuperAdmin)**: o seed só cria se existir a configuração abaixo e ainda não houver nenhum SuperAdmin. Coloque em `appsettings.Development.json` (ou user-secrets):
   ```json
   "Seed": { "SuperAdmin": { "Nome": "Admin", "Email": "admin@exemplo.com", "Senha": "SuaSenha123" } }
   ```
   O seed roda ao iniciar a API, e só se o banco conecta e **não há migration pendente**.

URLs da API: `https://localhost:7232` e `http://localhost:5113`.

### 1.2 Site
```
cd Front\portaria-front
npm install
npm run dev
```
Abre em `http://localhost:5173`. A API é chamada em `https://localhost:7232/api` (constante em `src/services/api.js`). Entre com o SuperAdmin do passo 1.5.

Outros scripts: `npm run build`, `npm run lint`, `npm run format`.

### 1.3 App do morador
```
cd Mobile\portaria-morador
npm install
npx expo start -c
```
- **No navegador do PC**: tecle `w`. Usa `https://localhost:7232/api`. (Se o navegador reclamar do certificado, abra `https://localhost:7232/swagger` uma vez e aceite.)
- **No celular (Expo Go)**: o celular não enxerga o `localhost` do PC. Rode `ngrok http https://localhost:7232`, e em `src\config.js` coloque em `URL_CELULAR` o endereço do ngrok + `/api` (ex.: `https://abc123.ngrok-free.app/api`). PC e celular na mesma rede; se não conectar, `npx expo start --tunnel`. O endereço do ngrok muda a cada reinício na versão grátis.
- Ícones: se faltar, `npx expo install @expo/vector-icons`.

### 1.4 CORS
Origens liberadas em `Portaria.API\Program.cs`: `localhost:5173` (site), `8081` e `19006` (Expo web). O app nativo (celular) não usa CORS.

### 1.5 Ordem sugerida para um teste completo
1. API rodando com migrations aplicadas e SuperAdmin criado.
2. Site: entrar → **Condomínios** (cadastrar com endereço, número e cidade) → **Apartamentos** → **Moradores** (ou deixar o morador pedir cadastro).
3. App: **Criar conta** (informa o endereço do condomínio) → site: aba **Solicitações** → aprovar → entrar no app com e-mail e senha.

---

## 2. Arquitetura da API

Camadas (dependência de fora para dentro):

```
Portaria.API            Controllers, Program.cs (DI, JWT, CORS, Swagger)
Portaria.Application    DTOs (DTO/<Área>/), interfaces (repositórios, serviços)
Portaria.Domain         Entidades e enums (sem dependências)
Portaria.Infrastructure DbContext, Configurations (EF), Repositories, Services, Migrations, DbSeeder
```

- **Controllers** ficam em `Portaria.API\Controller\` (singular).
- **Serviços** com regra de negócio ficam em `Portaria.Infrastructure\Services\`. Os controllers só chamam serviços.
- **Configurations**: mapeamento EF por entidade em `Infrastructure\Data\Configurations\` (carregadas com `ApplyConfigurationsFromAssembly`).
- **Injeção de dependência**: tudo registrado em `Program.cs`. Serviço novo → registrar lá.
- **Multi-tenant por condomínio**: `IUsuarioLogado` (`UsuarioId`, `CondominioId`, `Perfil`) vem do token JWT. Consultas filtram pelo `CondominioId` do usuário logado.
- **Enums** (namespace global): `PerfilUsuario`, `StatusEncomenda`, `TipoAviso`, `TipoAutorizacao`, `StatusAutorizacao`, `PeriodicidadePlano` (Mensal=1, Anual=2), `StatusSolicitacao` (Pendente=1, Aprovada=2, Recusada=3).

### 2.1 Perfis e acesso
| Perfil | Onde entra | Observação |
|---|---|---|
| SuperAdmin | Site | Vê tudo, gerencia condomínios e planos |
| Administrador | Site | Do seu condomínio |
| Porteiro | Site | Encomendas, avisos, solicitações |
| Morador | App | Token de 7 dias; `POST /api/Auth/login-morador`. `/api/Auth/login` recusa Morador |

Token do site: 60 min (`Jwt:ExpirationInMinutes`).

### 2.2 Controllers e áreas
| Controller | Para quê |
|---|---|
| `AuthController` | Login do site e do morador |
| `CondominioController` | Cadastro de condomínios |
| `ApartamentosController` | Apartamentos/blocos e moradores por apartamento |
| `UsuariosController` | Moradores, equipe, administradores |
| `EncomendasController` | Receber, avisar, retirar encomendas e histórico |
| `AvisosController`, `ComunicadosController`, `HistoricoAvisosController` | Avisos por WhatsApp (simulado) e comunicados |
| `AutorizacoesController` | Autorização de entrada de visitantes (lado portaria) |
| `AssinaturasController` | Planos e cobrança por condomínio |
| `ConfiguracoesCondominioController` | Configurações do condomínio |
| `RelatoriosController` | Relatórios |
| `MoradorController` | Rotas do app: `perfil`, `encomendas`, `avisos`, `autorizacoes` (GET/POST), `autorizacoes/{id}/cancelar` (só Morador) |
| `SolicitacoesCadastroController` | Portaria lista, aprova e recusa pedidos de cadastro |
| `AcessoMoradorController` | Rotas **sem login** do app: `buscar-condominio`, `solicitar-cadastro`, `redefinir-senha` |

`MoradorAuthController.cs` e `MoradorAuthService.cs` estão só com comentário (código antigo, podem ser apagados).

### 2.3 Regras importantes
- **Cadastro de morador pelo app**: o morador informa endereço, número e cidade do condomínio (a API normaliza acentos, maiúsculas e tipo de via), e nome, WhatsApp, e-mail, bloco, apartamento e senha. Vira uma `SolicitacaoCadastro` **Pendente**. Bloqueia se já houver pendente com o mesmo e-mail ou WhatsApp, ou se o e-mail já tem cadastro. Ao **aprovar**, cria o `Usuario` (usando a senha já guardada em hash) e o apartamento, se não existir. Ao **recusar**, o motivo aparece para o morador ao tentar entrar.
- **Esqueci minha senha**: direto, sem aprovação; exige e-mail + WhatsApp iguais aos do cadastro.
- **WhatsApp**: guardado só com dígitos, sem o 55. O mesmo número pode repetir dentro do mesmo apartamento.
- **Planos** (`AssinaturaService.Montar`): *mensal* = uma cobrança por mês no `DiaVencimento` (se o início for depois do dia, a primeira cobrança vai para o mês seguinte); *anual* = primeiro vencimento na `DataInicio`, depois a cada 12 meses (o `DiaVencimento` não é usado). Situações: SemPlano, Suspenso, Atrasado, AVencer (7 dias no mensal, 30 no anual), EmDia. Renovação anual pode ser registrada a partir de 60 dias antes.
- **Comunicados**: o texto usa `{nome}`; a saudação "Olá, {nome}!" é removida do resumo.
- **WhatsApp real**: hoje `WhatsAppSenderSimulado` só simula. Para integrar (Meta Cloud API), implemente `IWhatsAppSender` e troque o registro em `Program.cs`.

### 2.4 Migrations
Sempre geradas pelo Package Manager Console (não escrever à mão):
```
Add-Migration NomeDaMigration
Update-Database
```
Padrão: projeto padrão `Portaria.Infrastructure`, inicialização `Portaria.API`. Migrations em `Portaria.Infrastructure\Migrations`.

---

## 3. Site (`Front\portaria-front\src`)

- **Navegação por estado**, sem rotas de URL: `App.jsx` tem `COMPONENTES` (chave → componente da página) e `config\paginas.jsx` tem `PAGINAS` (chave, título, ícone, grupo do menu, perfis que enxergam).
- **Nova página**: criar `pages\<Nome>\<Nome>.jsx` → registrar em `COMPONENTES` (`App.jsx`) → registrar em `PAGINAS` (`config\paginas.jsx`).
- `services\api.js`: todas as chamadas à API (`requisicao()` injeta o token). Novo endpoint → nova função aqui.
- `context\AuthContext.jsx`: sessão e perfil do usuário logado.
- Componentes reutilizáveis (`components\`): `PageTable` (tabela com busca/ordenar/paginação), `FormDialog` (diálogo de formulário), `ConfirmDialog` (confirmação, sem prop de texto do botão), `AppSnackbar` (avisos), `StatusChip` e variantes, `Menu`.
- `utils\`: `perfis.js` (formatarApartamento, formatarDataHora, formatarTelefone, somenteDigitos), `validation.js`, `whatsapp.js`, `xlsx.js` (exportar), `periodo.js`.
- Páginas: Início, Encomendas, Paradas, Autorizações, Avisos, Comunicados, Histórico de avisos, Moradores, **Solicitações**, Apartamentos, Equipe, Administradores, Relatórios, Condomínios, Planos e cobrança, Configurações, Perfil.

---

## 4. App do morador (`Mobile\portaria-morador`)

- `App.js`: login e 5 abas (Início, Encomendas, Visitas, Avisos, Perfil), cabeçalho escuro, avatar leva ao Perfil.
- `src\config.js`: `API_URL` (web = localhost; celular = `URL_CELULAR`).
- `src\api.js`: chamadas (entrar, perfil, encomendas, avisos, autorizações, buscarCondominio, solicitarCadastro, redefinirSenha). Token: `localStorage` na web, `expo-secure-store` no celular.
- `src\ui.js`: cores (iguais às do site), `Botao`, `Selo`, `IconeRedondo`, `Vazio`, `Erro`, `Linha` e formatadores/máscaras.
- `src\screens\`: `Login` (entrar / criar conta / esqueci senha), `Cadastro`, `EsqueciSenha`, `AcessoCard`, `Inicio`, `Encomendas` (com detalhe), `Autorizacoes` (visitas, filtros, formulário), `Avisos`, `Perfil`.

---

## 5. Problemas comuns

| Sintoma | Causa / solução |
|---|---|
| API sobe mas sem SuperAdmin | Faltou `Seed:SuperAdmin` na configuração, ou há migration pendente (`Update-Database`) |
| `Invalid object name 'SolicitacoesCadastro'` | Falta `Add-Migration SolicitacoesCadastro` + `Update-Database` |
| Site: erro de rede/CORS | API fora do ar, ou site em porta diferente de 5173/8081/19006 |
| Site: erro de certificado | Abrir `https://localhost:7232/swagger` e aceitar; ou `dotnet dev-certs https --trust` |
| App no celular: "Network request failed" | `URL_CELULAR` não configurado/desatualizado (ngrok mudou), ou API parada |
| App: `... is not a function` depois de atualizar código | Cache do Metro: `npx expo start -c` |
| Morador de teste não consegue entrar | Moradores do seed/cadastro antigo não têm senha; defina a senha no site (Moradores → editar) |
| Login recusado "aguardando aprovação"/"recusada" | Solicitação pendente ou recusada; ver aba Solicitações |

---

## 6. Limitações conhecidas
- As rotas sem login (`AcessoMoradorController`) **não têm limite de tentativas** (rate limiting).
- "Esqueci minha senha" só exige e-mail + WhatsApp; quem souber os dois consegue trocar a senha.
- Envio de WhatsApp é simulado.
- Condomínio inativo ainda aparece com cobrança em Planos.
- Chave JWT (`Jwt:Key`) no `appsettings.json`: em produção, mover para user-secrets/variável de ambiente e **não** versionar a chave real.

## 7. Convenções do projeto
- Commits em português, prefixo `feat:`, `fix:`, `docs:`.
- Mudanças de banco sempre por migration gerada pelo Visual Studio.
- Mudou DTO na API → conferir `services\api.js` (site) e `src\api.js` (app).
