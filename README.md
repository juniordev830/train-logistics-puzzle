# Train Logistics Puzzle

**Navegação** · [Núcleo Python e planejamento](#núcleo-python-e-planejamento) · [Código e estudo](docs/ENGENHARIA_REVERSA.md)

O repositório reúne duas implementações independentes: o jogo visual em
Phaser e um núcleo Python executável no terminal. Nenhuma exige a outra
para rodar e ambas tratam somente de cenários fictícios.

## Jogo de navegador em Phaser

**Status:** jogo 2D local com quatro níveis fixos em Phaser 3 e TypeScript; versão 0.1.0 em validação comercial.

### Como jogar
- Clique/toque nos segmentos de trilho para girar retas e curvas.
- Pelo teclado, use **Tab** para focar o tabuleiro, **setas** para mudar a casa destacada e **Espaço** para girar o trilho selecionado. Estações e casas vazias não giram.
- Use também os botões HTML **Norte**, **Oeste**, **Leste**, **Sul** e **Girar trilho selecionado**. A descrição da casa (linha, coluna, tipo e conexões) acompanha a seleção, a rotação, desfazer/refazer e a restauração. Não é preciso tocar nas pequenas peças do Canvas para jogar.
- Conecte a estação **verde** (esquerda) à estação **dourada** (direita).
- Clique em **Testar rota** ou pressione Enter para enviar o trem. Enquanto o teste estiver em andamento, **Cancelar teste** ou Esc (com foco no tabuleiro) interrompe a animação e volta à edição sem alterar rotações, movimentos, histórico ou entregas anteriores.
- Se houver conexões quebradas, ajuste os trilhos e tente de novo.
- Selecione **Reiniciar partida** abaixo do tabuleiro ou pressione **R** para recomeçar. O botão também funciona em telas de toque. Se a partida tem rotações ou movimentos, tanto o botão quanto R pedem confirmação: cancelar preserva o tabuleiro e o histórico; confirmar reinicia o nível sem apagar as conclusões da sessão. Exporte a partida antes de reiniciar se quiser guardá-la.

### Iniciar

Requer Node.js 20.19+:

```bash
npm ci --ignore-scripts
npm run dev
```

Abra o endereço exibido pelo Vite. O `package-lock.json` fixa a árvore de dependências usada também no CI; `npm ci` não atualiza o arquivo. Para atualizar uma dependência, revise o lockfile e repita os testes e o build.

### Testes

```bash
npm test
npm run build
```

As regras puras em `src/rules.ts` validam conexões, detecção de ciclos, fronteiras e rota completa. `src/main.ts` contém o painel e as interações do jogo.

O Vite usa a distribuição Arcade da mesma versão de Phaser fixada no lockfile. A cena não usa Matter; se o jogo passar a precisar desse sistema de física, revise a seleção em `vite.config.ts` e repita os testes no navegador.

### Escopo e limites

O jogo possui quatro níveis fixos (Desvio norte, Desvio sul, Duplo desvio e Serpentina), trajetórias determinísticas, desenho geométrico e trem animado. A quarta fase, Serpentina, percorre 15 casas e todas as cinco linhas do tabuleiro, exigindo novas combinações de retas e curvas. Após a entrega, use **Próximo nível**; ao concluir a quarta fase, o jogo retorna à primeira mantendo as conclusões da sessão. Cópias JSON v1 dos três níveis anteriores continuam válidas. Se o foco permanecia no tabuleiro, no teste ou no botão de cancelamento, ele passa ao próximo nível, trazendo o controle para a tela. O jogo não rouba o foco de outros controles. A contagem de conclusões fica na sessão. Não há sistema de pontuação online, locomotivas 3D ou logística real.

### Evolução

A evolução ainda inclui níveis gerados, obstáculos, planejamento de tempo, novas locomotivas e suporte avançado a acessibilidade. Não há validação de dispositivos físicos, publicação ou garantia comercial.


### Desfazer e refazer edições

- **Z** desfaz a última rotação de trilho.
- **Y** refaz a rotação desfeita.
- Se você desfizer e girar outro trilho, o histórico de refazer é descartado para evitar estados incompatíveis.
- As 100 últimas rotações ficam disponíveis para desfazer, sem armazenar histórico indefinidamente.
- Enquanto o trem estiver em movimento ou após a entrega, os comandos não alteram o tabuleiro. Cancele o teste em andamento para retornar à edição; após a entrega, use **Próximo nível** ou reinicie com **R**.

O histórico imutável fica em `src/history.ts`, com testes unitários em `tests/history.test.mjs`. O contador de movimentos continua representando o total de rotações feitas na partida, inclusive aquelas posteriormente desfeitas.

### Desfazer e refazer em blocos

Além de **Z** e **Y** (uma jogada), use **Shift+Z** para desfazer até **5 jogadas** e **Shift+Y** para refazer até **5 jogadas**. A operação para automaticamente no começo ou fim do histórico, sem modificar snapshots anteriores nem permitir contagens inválidas. Os atalhos ficam desativados durante a animação do trem ou depois da vitória. Segurar Z ou Y não percorre o histórico: solte e pressione novamente para aplicar outro comando.

<!-- mapa-arquitetura: referencia-2026-12-17 -->
## Mapa de arquitetura

```mermaid
flowchart TD
  subgraph MAPA["Fluxo do projeto"]
      subgraph WEB["Jogo no navegador · Phaser"]
          input(["Toque, clique ou teclado"])
          scene("Tabuleiro, trem e painel<br/>src/main.ts")
          input -->|"gira peças, testa, confirma reinício ou conduz ao próximo nível"| scene
      end
      subgraph RULES["Regras do jogo web · TypeScript"]
          route("Conexões e trajeto<br/>src/rules.ts")
          history("Histórico de rotações<br/>src/history.ts")
          cursor("Cursor e descrição da casa<br/>src/board-cursor.ts")
          levels("Quatro níveis fixos<br/>src/levels.ts")
          progress("Cópia JSON validada<br/>src/progress.ts")
      end
      subgraph PY["Simulação independente · Python"]
          engine("Grade e percurso<br/>core.py")
          tests("Testes de rotas<br/>tests/test_core.py")
          tests -->|"verificam o núcleo"| engine
      end
      scene -->|"valida, avança ou cancela o teste"| route
      scene -->|"desfaz e refaz rotações"| history
      scene -->|"move e anuncia a casa destacada"| cursor
      scene -->|"seleciona nível"| levels
      scene -->|"exporta e restaura"| progress
  end
    class input,scene ui
    class route,history,cursor,levels,progress model
    class engine,tests sim

    classDef ui fill:#DDEBFA,stroke:#45648B,color:#14283C
    classDef model fill:#DCF0E4,stroke:#426C54,color:#173529
    classDef sim fill:#F3E9D7,stroke:#796342,color:#382913
  style MAPA fill:#e4e8fb,stroke:#9b8cba,color:#232642
  style WEB fill:#eef3ff,stroke:#8b80ad,color:#222440
  style RULES fill:#e9f4ef,stroke:#8b80ad,color:#222440
  style PY fill:#faf0e5,stroke:#8b80ad,color:#222440
```

Código: [Cena Phaser](src/main.ts) · [regras da rota](src/rules.ts) · [histórico](src/history.ts) · [cursor](src/board-cursor.ts) · [núcleo Python](core.py).

A cena Phaser não chama o simulador Python; a grade e as regras de cada demonstração rodam de forma independente.

## Núcleo Python e planejamento

### O que já funciona

- No jogo Phaser, gire as peças no tabuleiro e teste a rota entre as estações.
- No núcleo Python, monte a grade com `put` e simule a rota passo a passo.
  O resultado contém o estado, o motivo da parada e as coordenadas visitadas.

### O que ainda falta

Não há formato para salvar e carregar níveis criados pelo jogador no núcleo Python nem editor
visual integrado ao núcleo Python. A interface Phaser é um jogo independente,
não uma interface para editar os mapas de `core.py`.

### Testes do núcleo Python

Grade ferroviária e simulação passo a passo de trilhos compatíveis, lacunas, curvas e chegada.

O arquivo `core.py` contém a implementação executável em Python 3.11+ e `tests/test_core.py` cobre regras, entradas inválidas e repetibilidade. O núcleo Python roda de forma independente da versão visual. Para corrigir uma peça sem reiniciar, use `puzzle.remove((x, y))` e depois `puzzle.put((x, y), conectores)`.

Para executar a demonstração:

```bash
python core.py
```

A demonstração deve terminar com `status='arrived'` após visitar, em ordem,
`(0, 0)`, `(1, 0)` e `(2, 0)`. Não é necessário instalar dependências Python.

Para verificar o comportamento:

```bash
python -m unittest discover -s tests -p 'test_*.py' -v
```

O GitHub Actions valida separadamente os testes Python, os testes do jogo e o build web em cada PR.

## Código e roteiro de estudo

Como detectar um ciclo na grade e evitar que a prévia de rota fique presa? O [guia de engenharia reversa](docs/ENGENHARIA_REVERSA.md) reúne o mapa dos módulos e uma pergunta técnica baseada no projeto.

Mantido por [João Junior](https://github.com/juniordev830).

Ao validar uma rota, coordenadas fracionárias, furos no tabuleiro e rotações inválidas nas peças do trajeto retornam rota vazia, em vez de travar a simulação.

## Partida local e recuperação

Os botões HTML **Testar rota**, **Cancelar teste**, **Desfazer**, **Refazer**, **Reiniciar partida**
e **Próximo nível** funcionam por toque e teclado; mensagens são anunciadas
na região de status. Os atalhos só atuam com o tabuleiro focado.
A seção **Selecionar trilho** oferece navegação HTML por quatro direções e
rotação selecionada com alvos de pelo menos 44×44 pixels CSS. Uma região de
status anuncia a linha/coluna (a partir de 1), tipo e conexões da casa sem
repetir o anúncio a cada quadro da animação. É possível explorar o tabuleiro,
girar as peças e concluir um nível somente pelos controles HTML. A animação
continua visual (Canvas); não houve teste com leitor de tela ou aparelho
físico, nem certificação de acessibilidade integral.

**Exportar partida** gera JSON local com nível, rotações, movimentos e níveis
concluídos. Após recarregar, use **Restaurar partida**, escolha a cópia e
confirme. A importação rejeita formato inválido, campos extras, posições de
estações alteradas e arquivos acima de 16 KiB; uma falha preserva a partida.
O histórico desfazer/refazer e a animação não são restaurados: teste novamente
a rota. O arquivo é fornecido pelo jogador, não é placar autenticado.
Nenhum dado é enviado a servidores; não há armazenamento automático.

## Distribuição e verificação

```sh
npm ci --ignore-scripts
npm test
npm run build
npm audit --audit-level=high
npx playwright-core install chromium
npm run test:browser
python3 -m unittest discover -s tests -p 'test_*.py'
python3 tests/package_test.py
python3 scripts/package.py ../train.zip
```

Execute o build local com `npx vite preview --host 127.0.0.1`.
O ZIP de fonte tem manifesto explícito, rejeita links simbólicos e não
sobrescreve saídas. Reproduza extraindo em diretório novo e repetindo comandos.
Exporte uma partida antes de trocar de versão; para reversão, reconstrua o
commit aprovado anterior. A versão anterior com três fases não aceita arquivos que indiquem a quarta fase no nível atual ou nas conclusões.

Código e ilustrações geométricas locais: MIT do projeto; sem áudio, imagens
ou fontes de terceiros vendidas separadamente. O build incorpora Phaser
3.90.0 (MIT), EventEmitter3 5.0.4 (MIT) e avisos de Earcut (ISC) e Simplify.js
(BSD) extraídos da própria distribuição Arcade. `dist/licenses/` contém
esses avisos e o texto MIT do projeto. Ferramentas de desenvolvimento não são
redistribuídas como binário. A CI valida testes, navegador real, auditoria,
ZIP duplicado e instalação isolada; não publica o jogo.

Medição local (Node 24.24.0, Chromium headless, Linux): mediana de cinco
recargas até status do nível visível de 141,85 ms; instalação extraída,
157,96 ms. O bundle JS mediu 1.379,17 kB (311,17 kB gzip); Vite emite aviso
de tamanho de chunk. Não é medição de celular físico nem garantia de
latência. Os testes verificam os quatro níveis e larguras 320/390/768/1440 px
sem transbordamento horizontal.
