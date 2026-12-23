# Bible reading

Aplicativo web (PWA) para ler a Bíblia inteira em **ordem cronológica** em 365 dias,
de **23 de dezembro de 2026** (Gênesis 1–4) a **22 de dezembro de 2027**
(Apocalipse 19–22), com 3 a 4 capítulos por dia.

Funcionalidades:

- Leitura do dia com marcação capítulo a capítulo
- Plano completo dos 365 dias
- Ofensiva diária estilo Duolingo, com congelamentos
  (2 iniciais, +1 a cada 7 dias de sequência, uso automático ao perder um dia
  e botão para congelar hoje manualmente)
- Anotações por dia, acessíveis por calendário mensal
- Backup em JSON (exportar/importar), já que os dados ficam salvos no aparelho
- Funciona offline depois de aberto uma vez; pode ser instalado na tela inicial

A ordem cronológica dos capítulos é baseada no plano da **Blue Letter Bible**,
a mesma seguida pela [Nova Bible](https://novabible.app/reading-plans/chronological-bible-reading-plan),
com os dias redistribuídos para 3 a 4 capítulos por dia
(365 dias, 1.189 capítulos, 66 livros, sem duplicados nem faltantes).

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Página principal |
| `styles.css` | Visual (papel bege, ferrugem, verde-musgo; modo escuro cacau) |
| `app.js` | Lógica do app (ofensiva, notas, backup) |
| `plan.js` | Dados do plano de leitura (365 dias) |
| `manifest.webmanifest` | Manifesto do PWA (nome, ícone, tela cheia) |
| `sw.js` | Service worker (funcionamento offline) |
| `icon.png` | Imagem exibida no topo da tela inicial |
| `icon-192.png` / `icon-512.png` | Ícones do app (192×192 e 512×512) |
| `apple-touch-icon.png` | Ícone para iPhone/iPad (180×180) |

Não há dependências externas nem etapa de build: é só HTML, CSS e JavaScript puros.

## Como publicar no GitHub Pages

1. Crie um repositório **público** no GitHub (por exemplo, `bible-reading`).
2. Envie todos os arquivos desta pasta para a raiz do repositório
   (os arquivos de texto e também os PNGs do ícone — veja abaixo).
3. No repositório, abra **Settings → Pages**.
4. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
5. Em **Branch**, selecione `main` e a pasta `/ (root)`, e clique em **Save**.
6. Aguarde um ou dois minutos. O endereço do app será algo como
   `https://SEU-USUARIO.github.io/bible-reading/`.

### Subindo os PNGs do ícone manualmente

Se os arquivos forem enviados pelo site do GitHub:

1. Na página do repositório, clique em **Add file → Upload files**.
2. Arraste os quatro PNGs (`icon.png`, `icon-192.png`, `icon-512.png` e
   `apple-touch-icon.png`) para a área de envio.
3. Clique em **Commit changes**.

Os nomes precisam ser exatamente esses, na raiz do repositório, porque o
`index.html` e o `manifest.webmanifest` apontam para eles.

## Instalar no celular

Abra o endereço do GitHub Pages no navegador do celular e toque em
**Adicionar à tela inicial** (Android/Chrome: menu ⋮ → *Instalar app* ou
*Adicionar à tela inicial*; iPhone/Safari: botão Compartilhar →
*Adicionar à Tela de Início*). O Bible reading passa a abrir como um
aplicativo, com o ícone da Bíblia ferrugem.

## Onde ficam os dados

Marcações, anotações, ofensiva e congelamentos são salvos no `localStorage`
do navegador, **neste aparelho**. Não há conta nem servidor. Por isso:

- Use a aba **Backup** do app para baixar um arquivo JSON de vez em quando.
- Ao trocar de celular, importe esse arquivo no aparelho novo.
- Limpar os dados do navegador apaga o progresso — o backup protege você.
