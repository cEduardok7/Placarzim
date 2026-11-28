# Brasileirão Palpites no Netlify (atualização automática)

Nesta pasta estão os arquivos do site:

- `index.html`: o site.
- `netlify.toml`: a configuração do Netlify.
- `netlify/functions/jogos.mjs`: a função que busca os jogos na football-data.org.

Quando o site abre no Netlify, ele pede os jogos para essa função e monta a tabela, as chances e o resto com os resultados do momento. Se a API falhar, ele usa os dados que já estão escritos no `index.html`.

## Passo a passo

### 1. Chave da API (grátis)
1. Crie a conta em https://www.football-data.org/client/register
2. A chave (API token) chega por e-mail. Guarde, você vai precisar dela no passo 3.

### 2. GitHub
1. Crie um repositório novo, por exemplo `brasileirao-palpites`. Ele pode ser privado.
2. Envie os arquivos desta pasta mantendo as pastas: `index.html`, `netlify.toml` e a pasta `netlify` com `functions/jogos.mjs` dentro. Dá para arrastar tudo de uma vez na página do repositório, em "Add file → Upload files".

### 3. Netlify
1. Entre em https://app.netlify.com e escolha "Add new site → Import an existing project → GitHub".
2. Escolha o repositório. Deixe os campos de build como estão, porque o `netlify.toml` já cuida disso.
3. Antes de publicar (ou depois, em "Site configuration → Environment variables"), crie a variável:
   - Nome: `FOOTBALL_DATA_KEY`
   - Valor: a chave do passo 1
4. Clique em Deploy. Se você criou a variável depois do primeiro deploy, rode um novo em "Deploys → Trigger deploy".

### 4. Testar
- Abra `https://SEU-SITE.netlify.app/api/jogos`. Tem que aparecer uma lista de jogos (texto JSON).
  - Se aparecer `{"erro": "Falta a variável FOOTBALL_DATA_KEY..."}`, falta o passo 3.3.
  - Se aparecer `football-data.org respondeu 403`, a chave não dá acesso ao Brasileirão. Me mande o erro.
- Abra o site. No topo deve aparecer **"Atualizado DD/MM, HHhMM"** em vez de "Dados de".

## Como funciona
- Os resultados ficam guardados no Netlify por 1 minuto. O plano grátis da API aceita 10 consultas por minuto, então não tem risco de estourar.
- Na aba **Ao vivo**, os placares dos jogos em andamento chegam sozinhos, e a página se recarrega a cada 2 minutos durante os jogos.
- O plano grátis da football-data.org pode mostrar o placar ao vivo com alguns minutos de atraso.
- Para o campeonato do ano que vem, troque a variável `TEMPORADA` no Netlify (o padrão é 2026). O site ainda precisaria de ajustes para uma temporada nova.
