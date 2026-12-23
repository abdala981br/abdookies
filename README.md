# Abdookies

Aplicação web da **Abdookies** para vitrine de cookies, encomendas via carrinho e área administrativa interna.

O projeto foi construído com **React + Vite + Tailwind CSS**, usa **Firebase** para dados/autenticação e inclui recursos como catálogo, controle de pedidos/operações, estoque, clientes, mural de ideias e páginas de marketing/eventos.

## Funcionalidades

### Loja (público)
- **Cardápio dinâmico** com produtos ativos buscados no backend.
- **Separação automática de produtos** em:
  - **Pronta entrega** (há estoque disponível e sem data futura de fornada)
  - **Encomendar / Cardápio** (sob encomenda ou com próxima fornada)
  - **Fora do cardápio** (itens não visíveis)
- **Carrinho de compras** com gaveta lateral (`CartDrawer`).
- **Cálculo de disponibilidade** considerando pedidos pendentes.
- **Banners promocionais** com carrossel e link para páginas de evento.
- **Mural da Comunidade** para envio de ideias/feedbacks.
- **Banner de consentimento de cookies/termos** (salvo no `localStorage`).
- **Páginas públicas**:
  - `/` — vitrine
  - `/termos` — termos de uso
  - `/evento/:slug` — landing page de evento/campanha

### Área administrativa (protegida)
Acesso em `/admin/*` (rota protegida):

- `/admin` — Dashboard
- `/admin/operations` — Operações/Pedidos
- `/admin/inventory` — Estoque
- `/admin/catalog` — Catálogo de produtos
- `/admin/customers` — Clientes
- `/admin/ideas` — Ideias/feedbacks recebidos
- `/admin/marketing` — Marketing/CMS (banners/landing pages)

## Tecnologias

- [React 18](https://react.dev/)
- [Vite 5](https://vitejs.dev/)
- [React Router DOM](https://reactrouter.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Firebase](https://firebase.google.com/)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [Lucide React](https://lucide.dev/) (ícones)

## Estrutura do projeto (resumo)

```text
.
├── public/                  # Arquivos estáticos (logo, favicon etc.)
├── src/
│   ├── components/
│   │   ├── admin/           # Layout e componentes da área admin
│   │   ├── storefront/      # Componentes da vitrine/carrinho
│   │   ├── ui/              # Componentes de UI reutilizáveis
│   │   ├── ErrorBoundary.jsx
│   │   └── ProtectedRoute.jsx
│   ├── hooks/               # Hooks de negócio (produtos, carrinho, CMS, operações...)
│   ├── pages/
│   │   ├── admin/           # Páginas da área administrativa
│   │   ├── LandingPage.jsx
│   │   ├── Login.jsx
│   │   ├── Storefront.jsx
│   │   └── Terms.jsx
│   ├── services/            # Integrações/serviços (ex.: Firebase)
│   ├── App.jsx              # Rotas principais
│   ├── main.jsx             # Bootstrap da aplicação
│   └── index.css            # Estilos globais (Tailwind)
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

## Pré-requisitos

- **Node.js** (recomendado: versão LTS recente)
- **npm** (ou outro gerenciador compatível)

## Como rodar localmente

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Inicie o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

3. Abra no navegador o endereço exibido pelo Vite (normalmente `http://localhost:5173`).

## Scripts disponíveis

- `npm run dev` — inicia o ambiente de desenvolvimento
- `npm run build` — gera o build de produção
- `npm run preview` — pré-visualiza o build localmente

## Configuração do Firebase

Este projeto usa Firebase (dependência `firebase` no `package.json`).  
A configuração costuma ficar em arquivos dentro de `src/services/` (por exemplo, inicialização do Firebase).

Antes de rodar em um novo ambiente, verifique:

- credenciais/configuração do projeto Firebase
- regras de autenticação (para acesso ao admin)
- coleções/documentos esperados pelo app (produtos, pedidos, banners, ideias etc.)

> **Importante:** não versione chaves/segredos sensíveis. Se o projeto usar variáveis de ambiente, mantenha um arquivo local (ex.: `.env`) fora do controle de versão.

## Rotas principais

### Públicas
- `/` — loja/cardápio
- `/login` — login
- `/termos` — termos de uso
- `/evento/:slug` — landing page dinâmica por slug

### Privadas (admin)
- `/admin/`
- `/admin/operations`
- `/admin/inventory`
- `/admin/catalog`
- `/admin/customers`
- `/admin/ideas`
- `/admin/marketing`

## Observações

- A loja possui um aviso de **fase BETA** no banner de cookies/termos.
- O cálculo de "pronta entrega" considera o estoque do produto descontando itens em pedidos pendentes.
- Os banners da vitrine são renderizados a partir de conteúdo HTML cadastrado no CMS (com suporte a classes Tailwind).

## Build e deploy

Para gerar a versão de produção:

```bash
npm run build
```

A saída será gerada na pasta `dist/` (padrão do Vite), pronta para deploy em serviços de hospedagem estática (ex.: Vercel, Netlify, Firebase Hosting).

---

Se quiser, eu também posso adaptar este README para um formato mais comercial (apresentação da marca) ou mais técnico (com detalhes de Firebase/coleções e fluxo de dados).
