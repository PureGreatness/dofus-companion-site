# Dofus Companion

Website e página de acesso para amigos: https://puregreatness.github.io/dofus-companion-site/

Site estático em HTML, CSS e JavaScript, publicado pelo GitHub Pages a partir da raiz de `main`. Não precisa de build. Para pré-visualizar: `python -m http.server 8769` e abrir `http://localhost:8769`.

`site.js` trata dos separadores, menu e ampliação das capturas. `access.js` mantém os pedidos, recuperação e downloads nas funções existentes do Supabase. O download por código também funciona sem JavaScript. O pedido e a recuperação de acesso precisam de JavaScript.

`theme.js` e `theme.css` partilham o seletor Claro, Escuro e Automático entre o website e a administração. A escolha fica no `localStorage` (`dc-theme`) e sincroniza-se entre separadores. Automático acompanha `prefers-color-scheme`, incluindo alterações do tema de aplicações do Windows com a página aberta. Sem uma escolha guardada, o website usa Automático e a administração mantém Escuro. O script carrega no cabeçalho para aplicar a escolha antes da primeira pintura.

`admin.html` e `admin.css` são a interface de administração. A chave de administração fica apenas no `sessionStorage` do separador e segue no cabeçalho `X-Admin-Key`. Não colocar chaves nem credenciais neste repositório.
