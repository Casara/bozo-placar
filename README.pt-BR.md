# Bozó Placar

[![CI](https://github.com/Casara/bozo-placar/actions/workflows/ci.yml/badge.svg)](https://github.com/Casara/bozo-placar/actions/workflows/ci.yml)
[![Deploy](https://github.com/Casara/bozo-placar/actions/workflows/pages.yml/badge.svg)](https://github.com/Casara/bozo-placar/actions/workflows/pages.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

Marcador de partidas presenciais de **General Bozó**. Os dados e o copo são
de verdade; o aplicativo substitui a folha de papel. Ele não sorteia dados.

Read this in [English](README.md).

**Abrir:** <https://casara.github.io/bozo-placar/>

## Recursos

- Registra uma jogada em no máximo três toques: casa, opção, confirmar. Os
  pontos de cada opção aparecem antes da escolha.
- Modos **Normal** e **De Boca** (+5 pontos para Full, Seguida, Quadra ou
  Bozó no 1º arremesso), mais a regra tradicional opcional "Bozó de boca
  vence na hora".
- "Queimar jogada" (marcar zero numa casa), diferenciada de uma casa vazia.
- Controle de vez e de rodadas, desfazer (quantas jogadas quiser, mesmo
  depois do fim), ranking final com empates e uma barra por jogador
  mostrando quanto do total veio das faces e quanto das combinações.
- A tabela completa: jogadores nas linhas no tablet e no computador,
  transposta no celular.
- As regras no próprio aplicativo, com os valores que ele usa de fato, e as
  regras e a folha de pontuação em PDF para imprimir.
- Compartilhar o aplicativo, ou a classificação final de uma partida em
  texto, pela tela de compartilhar do celular (WhatsApp, Telegram,
  e-mail...); onde ela não existe, o texto é copiado.
- Tema claro, escuro ou do sistema.
- Instalável como aplicativo (PWA), funciona offline e mantém a tela ligada
  durante a partida. A tela de configuração oferece a instalação: um botão
  no Android e no computador, instruções no iPhone (Compartilhar →
  Adicionar à Tela de Início).

## Ranking e empates

As regras não dizem como numerar as posições depois de um empate, e há duas
convenções comuns:

| Convenção | Totais 50, 50, 40, 30 | A posição indica |
| --- | --- | --- |
| **Competição** (usada aqui) | 1º, 1º, **3º**, 4º | quantos jogadores ficaram à sua frente, mais um |
| Densa | 1º, 1º, **2º**, 3º | quantos totais diferentes ficaram à sua frente, mais um |

O Bozó Placar usa a de competição, a mesma dos esportes: com dois ouros
empatados não há prata, e a próxima medalha é bronze. Os empatados dividem
a posição e aparecem na ordem em que jogam; nenhum critério de desempate é
inventado. Se a partida terminar num Bozó de boca (regra opcional), esse
jogador fica em 1º e os demais contam a partir do 2º.

## Telas

Todas as telas do aplicativo, refeitas a partir do código pelo
`make screenshots`.

### Configuração

Modo de jogo, a regra opcional "Bozó de boca vence na hora" e os jogadores
na ordem em que jogam (arrastar, setas ou os botões para reordenar).

| Celular | Celular, tema escuro |
| :---: | :---: |
| <img src="docs/screenshots/setup-mobile.png" width="240" alt="Tela de configuração: modo de jogo e jogadores na ordem"> | <img src="docs/screenshots/setup-mobile-dark.png" width="240" alt="Tela de configuração no tema escuro"> |

<img src="docs/screenshots/setup-desktop.png" alt="Tela de configuração no computador">

### Partida

Uma jogada em três toques: casa, opção (os pontos aparecem antes) e
confirmar. No modo De Boca, uma combinação oferece a opção fora de boca e a
de boca.

| Casa de face | Combinação, De Boca | Tema escuro |
| :---: | :---: | :---: |
| <img src="docs/screenshots/game-mobile.png" width="240" alt="Tela da partida no celular: jogador da vez, casa F6 e 3 dados selecionados, botão confirmar"> | <img src="docs/screenshots/game-mobile-boca.png" width="240" alt="Casa F selecionada no modo De Boca: fora de boca por 20 pontos ou de boca por 25"> | <img src="docs/screenshots/game-mobile-dark.png" width="240" alt="Tela da partida no tema escuro"> |

No tablet ou no computador, a tabela completa fica ao lado do painel de
jogada:

<img src="docs/screenshots/game-desktop.png"
  alt="Tela da partida no computador: tabela com os jogadores nas linhas e o painel de jogada ao lado">

<img src="docs/screenshots/game-desktop-dark.png" alt="Tela da partida no computador, no tema escuro">

### Resultado

Um cartão por jogador, com uma barra dividida entre pontos de faces e de
combinações. Empatados dividem a posição; quem vence com Bozó de boca fica
em primeiro independentemente dos pontos. "Compartilhar resultado" envia a
classificação em texto.

| Resultado | Tema escuro | Empate | Bozó de boca |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/result-mobile.png" width="190" alt="Tela de resultado: um cartão por jogador com uma barra dividida entre pontos de faces e de combinações"> | <img src="docs/screenshots/result-mobile-dark.png" width="190" alt="Tela de resultado no tema escuro"> | <img src="docs/screenshots/result-tie-mobile.png" width="190" alt="Resultado com dois jogadores empatados em primeiro e o seguinte em terceiro"> | <img src="docs/screenshots/result-instant-mobile.png" width="190" alt="Resultado de uma partida vencida na hora com Bozó de boca"> |

No computador, onde não há a tela de compartilhar do sistema, o texto é
copiado:

<img src="docs/screenshots/result-desktop.png" alt="Tela de resultado no computador, com o aviso Resultado copiado">

### Regras, partida salva, confirmações

| Regras | Partida salva | Partida salva ilegível | Descartar partida |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/rules-mobile.png" width="190" alt="Tela de regras no celular"> | <img src="docs/screenshots/resume-mobile.png" width="190" alt="Abertura com uma partida salva: continuar ou descartar"> | <img src="docs/screenshots/invalid-save-mobile.png" width="190" alt="Abertura com uma partida salva que não pôde ser lida, com a opção de descartar"> | <img src="docs/screenshots/discard-mobile.png" width="190" alt="Confirmação antes de descartar a partida atual, no tema escuro"> |

<img src="docs/screenshots/rules-desktop.png" alt="Tela de regras no computador, com a tabela de pontuação">

## Os dados ficam no aparelho

Não há servidor nem conta. A partida é salva no navegador depois de cada
jogada, só naquele aparelho: não sincroniza entre celulares, tablets e
computadores. Limpar os dados do navegador apaga a partida.

Depois de carregado, o aplicativo não faz nenhuma requisição de rede: sem
analytics, sem cookies, sem fontes ou scripts de outros sites.

## Desenvolvimento

Requer Node.js 22 ou mais recente (veja `.tool-versions`).

```sh
make install   # npm ci
make dev       # http://localhost:5173/bozo-placar/, também na rede local
make check     # tipos, lint, testes, build
make preview   # serve o build de produção como o GitHub Pages
make screenshots  # refaz docs/screenshots (precisa de Chrome ou Chromium)
make design    # refaz design/bozo-placar.figcraft e public/og.png (precisa do FigCraft)
make help      # todos os alvos
```

As regras do jogo ficam em `src/domain/`, em TypeScript puro, independente
do React e coberto por testes; os valores de pontuação são configurados em
`src/domain/rules.ts`. Veja o [AGENTS.md](AGENTS.md) (em inglês) para a
arquitetura, as invariantes e as decisões de design, e
[docs/architecture/](docs/architecture/) para os registros de decisões de
arquitetura (ADRs, em inglês).

Todas as telas, nos dois temas, também estão em
[design/bozo-placar.figcraft](design/bozo-placar.figcraft), um arquivo do
FigCraft refeito a partir do código pelo
`make design`: as cores são variáveis criadas do tema do app, então ele é o
ponto de partida para explorar um design, que depois volta para o código.

O `make dev` também fica acessível na rede local (o Vite mostra o
endereço), para testar uma mudança no celular conectado ao mesmo Wi-Fi.

## Publicação no GitHub Pages

Cada push na `main` gera o build, roda os testes e publica o site
(`.github/workflows/pages.yml`). Uma única vez, depois de criar o
repositório:

1. Envie o código para `https://github.com/Casara/bozo-placar`.
2. No repositório, abra **Settings → Pages** e, em **Build and deployment →
   Source**, escolha **GitHub Actions**.
3. Faça push na `main` (ou rode o workflow manualmente na aba **Actions**:
   **Deploy to GitHub Pages → Run workflow**).

Acompanhe a publicação na aba **Actions**; o endereço publicado aparece no
job `deploy` e em **Settings → Pages**.

O site é servido em `/bozo-placar/`. Se o repositório tiver outro nome,
altere `base` em `vite.config.ts`.

## Segurança

Veja o [SECURITY.md](SECURITY.md) (em inglês) para relatar uma
vulnerabilidade de forma privada.

## Licença

[MIT](LICENSE)
