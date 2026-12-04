# General Bozó — Anotação de Partidas

## 1. Objetivo

Desenvolver uma aplicação web para registrar e acompanhar partidas do General Bozó utilizando dados físicos e um copo.

A aplicação não deve simular lançamentos de dados. Os jogadores lançarão os dados fisicamente e utilizarão a aplicação para registrar suas escolhas, controlar a partida e acompanhar a pontuação.

A prioridade é praticidade: a aplicação deve ser rápida de operar durante uma partida presencial, sem exigir papel.

## 2. Plataforma, tecnologias e deploy

A aplicação deverá:

- Funcionar em computadores, tablets e smartphones.
- Ter interface responsiva e ser instalável como PWA.
- Funcionar offline após o primeiro carregamento e cache dos recursos necessários.
- Não possuir backend, autenticação ou banco de dados remoto.
- Persistir a última partida localmente no navegador.

### Stack definida

- React.
- TypeScript.
- Vite como ferramenta de desenvolvimento e build.
- CSS ou biblioteca de componentes leve, escolhida conforme as necessidades do design.
- Utilizar CSS Custom Properties (variáveis CSS) para definir e centralizar as cores e demais valores visuais compartilhados entre os temas claro e escuro.
- `localStorage` para persistência local.
- Service Worker para suporte offline e funcionamento como PWA.
- GitHub Pages para hospedagem.
- GitHub Actions para automação do build, testes e deploy.

Não utilizar Rust ou WebAssembly. Não introduzir tecnologias ou bibliotecas adicionais sem uma justificativa concreta.

### Temas visuais

A aplicação deverá oferecer tema claro, tema escuro e opção de acompanhar o tema do sistema operacional.

A implementação deverá permitir alternar os temas sem recarregar a página e sem afetar o estado ou o andamento da partida.

A preferência selecionada deverá ser persistida localmente, conforme definido na seção de persistência.

### GitHub Pages

O projeto deverá ser preparado desde o início para hospedagem no GitHub Pages.

- Configurar corretamente o `base` do Vite para o caminho do repositório.
- Garantir que scripts, estilos, ícones, manifest e demais recursos funcionem quando publicados em um subdiretório.
- Evitar caminhos absolutos que quebrem a aplicação no GitHub Pages.
- Criar workflow do GitHub Actions para instalar dependências com `npm ci`, executar os testes, gerar o build de produção e publicar o diretório `dist`.
- O deploy deverá ocorrer automaticamente após push ou merge na branch principal.
- Documentar no README como habilitar o GitHub Pages e acompanhar o deploy.

### PWA

Configurar:

- Web App Manifest.
- Nome e nome curto da aplicação.
- Ícones apropriados.
- Cores de tema e fundo.
- `start_url` e `scope` compatíveis com o caminho base do GitHub Pages.
- Service Worker para disponibilizar os recursos necessários offline.

A aplicação deverá continuar funcionando offline após a primeira instalação e carregamento dos recursos.

### Limites da persistência

A partida será armazenada no navegador e dispositivo utilizados. Não haverá sincronização automática entre computadores, tablets ou smartphones. A interface deverá deixar essa limitação clara.

## 3. Design e experiência de uso

A usabilidade é um requisito central.

A aplicação será utilizada durante uma partida presencial, portanto a interface deverá minimizar o número de ações necessárias para registrar uma jogada.

Priorizar:

- Poucos toques para registrar uma pontuação.
- Botões grandes e adequados ao toque.
- Destaque claro para o jogador da vez.
- Indicador de rodada e progresso.
- Feedback imediato após cada jogada.
- Evitar navegação desnecessária entre telas.
- Evitar formulários longos.
- Evitar digitação durante a partida.
- Interface adequada para desktop, tablet e smartphone.

No desktop e tablet, apresentar preferencialmente a tabela completa e um painel de registro de jogada.

No smartphone, adaptar a tabela e o painel de entrada para uma disposição vertical, mantendo o jogador da vez e o progresso facilmente visíveis.

### Tema claro e tema escuro

A aplicação deverá oferecer dois temas visuais:

- **Tema claro**.
- **Tema escuro**.

Requisitos:

- Disponibilizar um controle para alternar entre os temas, acessível tanto na configuração quanto durante uma partida.
- Permitir que o usuário escolha entre tema claro, tema escuro e, opcionalmente, acompanhar a preferência do sistema operacional.
- Utilizar o tema claro como padrão inicial quando não houver preferência salva nem preferência do sistema identificada.
- Aplicar o tema escolhido de forma consistente em todas as telas e componentes.
- Garantir contraste adequado, legibilidade e estados visuais claros nos dois temas.
- Evitar que a troca de tema altere ou interrompa o estado da partida.
- Aplicar a mudança imediatamente, sem recarregar a página.

## 4. FigCraft e MCP

Antes de desenvolver a interface:

1. Verificar se as ferramentas MCP do FigCraft estão disponíveis.
2. Utilizar o FigCraft para explorar e elaborar o design da aplicação.
3. Criar propostas para as telas de configuração, partida em andamento e resultado final.
4. Priorizar a experiência de uso em desktop, tablet e smartphone.
5. Implementar o design aprovado no projeto.

O FigCraft deverá ser utilizado como ferramenta de design, não como fonte das regras de negócio.

Não assumir que uma ferramenta MCP está disponível sem verificar sua configuração.

## 5. Configuração da partida

Antes de iniciar uma partida, solicitar:

### Modo de jogo

- Normal.
- De Boca.

O modo Normal deverá ser selecionado por padrão.

O modo de jogo deverá ser definido antes do primeiro registro de pontuação e permanecer fixo durante toda a partida.

### Jogadores

- Permitir cadastrar dois ou mais jogadores.
- Permitir informar o nome de cada jogador.
- Permitir adicionar e remover jogadores antes do início.
- Permitir reordenar os jogadores por drag-and-drop.
- Disponibilizar uma alternativa acessível para reordenar os jogadores.
- A ordem definida será utilizada durante toda a partida.

A partida deverá começar somente após a confirmação da configuração.

## 6. Categorias de pontuação

Cada jogador terá dez categorias:

- F1
- F2
- F3
- F4
- F5
- F6
- F (Full)
- S (Seguida)
- Q (Quadra)
- B (Bozó)

Também deverá existir uma coluna Total, calculada automaticamente.

### F1 a F6

O jogador deverá informar quantos dados utilizou para aquela categoria.

A pontuação será calculada automaticamente:

Quantidade de dados correspondentes × valor da face.

Exemplo: três dados com face 4 resultam em 12 pontos para F4.

O jogador poderá queimar a jogada e preencher a categoria com zero.

### F, S, Q e B

Pontuação normal:

- F (Full): 20 pontos.
- S (Seguida): 30 pontos.
- Q (Quadra): 40 pontos.
- B (Bozó): 50 pontos.

Esses valores deverão ser centralizados em uma configuração de regras, permitindo ajustes futuros.

### Modo De Boca

No modo De Boca, F, S, Q e B recebem um bônus de 5 pontos quando a combinação é obtida no primeiro arremesso.

A pontuação final será:

Pontuação normal + bônus de Boca.

O bônus será zero quando a combinação não for obtida no primeiro arremesso ou quando a partida estiver no modo Normal.

Exemplo: uma Quadra de 40 pontos obtida no primeiro arremesso durante uma partida De Boca resulta em 45 pontos.

A aplicação deverá registrar se a combinação foi obtida no primeiro arremesso, quando essa informação for aplicável.

## 7. Queimar a jogada

Queimar a jogada significa preencher uma categoria disponível com zero.

Essa ação será utilizada quando o jogador não conseguir uma combinação válida em uma categoria livre ou não desejar utilizá-la.

Regras:

- O jogador deverá escolher uma categoria ainda não preenchida.
- A categoria receberá pontuação zero.
- A categoria será considerada preenchida.
- A categoria não poderá ser utilizada novamente.
- A aplicação deverá diferenciar uma categoria zerada de uma categoria ainda não preenchida.

A interface deverá apresentar a ação como "Queimar jogada", não simplesmente "Zerar".

## 8. Tabela de pontuação

A tela principal deverá apresentar:

- Nome do jogador.
- F1 a F6.
- F.
- S.
- Q.
- B.
- Total.

O total de cada jogador deverá ser atualizado automaticamente.

Categorias já preenchidas não poderão ser selecionadas novamente para aquele jogador.

Uma categoria que recebeu zero também será considerada preenchida.

Destacar visualmente o jogador da vez.

## 9. Fluxo de registro de jogada

O jogador deverá ser identificado automaticamente pela aplicação.

O fluxo esperado:

1. Destacar o jogador da vez.
2. Exibir as categorias disponíveis para aquele jogador.
3. Permitir selecionar uma categoria.
4. Solicitar os dados necessários para registrar a pontuação.
5. Mostrar o resultado calculado.
6. Confirmar o registro.
7. Atualizar a tabela e o total.
8. Avançar automaticamente para o próximo jogador.

Para F1 a F6, solicitar a quantidade de dados correspondente à face.

Para F, S, Q e B, solicitar a combinação e a condição de primeiro arremesso, quando aplicável.

O registro deverá ser rápido e exigir poucos toques.

## 10. Controle de turnos e rodadas

A partida terá dez rodadas.

Cada rodada será concluída quando todos os jogadores tiverem realizado uma jogada.

Cada jogador deverá realizar exatamente uma jogada por rodada.

A aplicação deverá controlar:

- Rodada atual.
- Jogador atual.
- Próximo jogador.
- Conclusão da rodada.
- Encerramento da partida.

Não permitir avançar para o próximo jogador sem registrar uma categoria.

Não permitir iniciar uma nova rodada enquanto a rodada anterior estiver incompleta.

A partida deverá terminar após a conclusão da décima rodada.

Como existem dez categorias e dez rodadas, cada jogador deverá preencher exatamente uma categoria por rodada.

## 11. Desfazer jogada

Disponibilizar a opção de desfazer a última jogada registrada.

O desfazer deverá:

- Reverter a pontuação.
- Liberar a categoria.
- Restaurar o jogador e a rodada correspondentes.
- Atualizar o total.
- Atualizar o estado persistido.

A aplicação deverá permitir desfazer erros de operação sem comprometer a partida.

## 12. Encerramento e ranking

Após a décima rodada, exibir uma tela de resultado final.

O ranking deverá apresentar os jogadores em ordem decrescente de pontuação total.

Em caso de empate, manter os jogadores na mesma posição, sem aplicar critérios de desempate não definidos.

A tela final deverá permitir:

- Visualizar a tabela completa.
- Iniciar uma nova partida.
- Retornar à configuração inicial.

## 13. Persistência e gerenciamento da partida

Utilizar localStorage para persistir a última partida.

Salvar automaticamente após cada alteração relevante.

O estado deverá incluir:

- Modo de jogo.
- Jogadores e ordem.
- Pontuações.
- Categorias preenchidas.
- Rodada atual.
- Jogador atual.
- Estado da partida.
- Histórico suficiente para desfazer a última jogada.

Utilizar null para categorias ainda não preenchidas e zero para categorias preenchidas sem pontuação.

Ao abrir a aplicação, se houver uma partida salva, oferecer:

- Continuar partida.
- Descartar partida e iniciar uma nova.

Disponibilizar também uma opção explícita para descartar a partida atual ou salva.

O descarte deverá solicitar confirmação e remover o estado persistido.

Não iniciar uma nova partida silenciosamente sobre uma partida existente.

Além do estado da partida, persistir localmente a preferência de tema do usuário (claro, escuro ou sistema), mantendo-a entre sessões e recarregamentos da aplicação.

## 14. Arquitetura

Separar as regras do jogo da interface.

O domínio deverá ser independente do React e conter a lógica de:

- Cálculo de pontuação.
- Aplicação do bônus De Boca.
- Registro de resultados.
- Queima de jogada.
- Categorias disponíveis.
- Controle de turnos.
- Controle de rodadas.
- Desfazer jogada.
- Encerramento da partida.
- Cálculo do ranking.

A interface deverá consumir essas regras sem duplicar sua lógica.

Não introduzir backend, banco de dados, autenticação, Redux ou bibliotecas desnecessárias sem justificativa.

### Organização dos estilos e temas

- Centralizar as cores, fundos, superfícies, bordas, textos e demais valores visuais compartilhados em CSS Custom Properties.
- Definir os valores do tema claro no escopo global (`:root`).
- Definir os valores do tema escuro em um seletor específico, como `[data-theme="dark"]`.
- Os componentes deverão consumir as variáveis CSS, evitando valores de cores fixos espalhados pelos arquivos de componentes.
- A aplicação deverá aplicar o tema selecionado por meio de um atributo no elemento raiz, como `data-theme`.
- Utilizar `color-scheme` para permitir que elementos nativos do navegador, como controles de formulário e barras de rolagem, acompanhem o tema quando aplicável.
- A estrutura deverá permitir adicionar ou ajustar temas sem modificar individualmente os componentes da interface.

## 15. Processo de desenvolvimento

Antes de implementar:

1. Analisar as regras e identificar ambiguidades.
2. Verificar as ferramentas MCP disponíveis, especialmente FigCraft.
3. Propor a estrutura da aplicação.
4. Definir o modelo de estado da partida.
5. Definir as funções de domínio.
6. Elaborar o design das principais telas.
7. Apresentar uma proposta de fluxo de interface.

Depois da aprovação, implementar incrementalmente.

Priorizar primeiro o funcionamento correto da partida e das regras, depois aprimorar a experiência visual.

Criar testes automatizados para:

- Cálculo de pontuação.
- Bônus De Boca.
- Registro de categorias.
- Queima de jogada.
- Controle de turnos.
- Controle de rodadas.
- Desfazer jogada.
- Encerramento.
- Ranking.
- Recuperação da partida persistida.

## 16. Nome e identidade da aplicação

O nome deverá ser curto, fácil de pronunciar e adequado tanto para a aplicação web quanto para o nome exibido quando instalada como PWA.

Sugestões iniciais:

- **Bozó Placar** — direto e descritivo; comunica claramente que a aplicação registra a pontuação da partida.
- **Bozó Score** — alternativa com uma identidade mais internacional.
- **General Bozó** — mantém o nome completo do jogo e uma identidade mais tradicional.
- **Bozó 10** — nome curto que faz referência às dez rodadas da partida.

**Nome preferido até o momento: Bozó Placar.** A escolha ainda poderá ser validada durante a etapa de design.

Identidade sugerida:

- Nome da aplicação: Bozó Placar.
- Subtítulo: General Bozó — Marcador de partidas.
- Nome curto da PWA: Bozó.
- Nome sugerido para o repositório: `bozo-placar`.
- URL prevista no GitHub Pages: `https://<usuario>.github.io/bozo-placar/`.

A identidade visual deverá ser simples, moderna, legível e adequada ao uso durante partidas presenciais. O ícone deverá funcionar bem em tamanhos pequenos, especialmente na tela inicial de smartphones.

Utilizar o FigCraft, por meio das ferramentas MCP disponíveis, para explorar propostas de identidade visual, ícone e telas da aplicação. Não assumir que uma ferramenta MCP está disponível sem verificar sua configuração.
