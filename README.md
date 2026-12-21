# Train Logistics Puzzle

**Navegação** · [Núcleo Python e planejamento](#núcleo-python-e-planejamento) · [Código e estudo](docs/ENGENHARIA_REVERSA.md)

O repositório reúne duas demonstrações independentes: o jogo visual em
Phaser e um núcleo Python executável no terminal. Nenhuma exige a outra
para rodar e ambas tratam somente de cenários fictícios.

## Jogo de navegador em Phaser

**Status:** MVP 2D de puzzle ferroviário em navegador com Phaser 3 e TypeScript.

### Como jogar
- Clique/toque nos segmentos de trilho para girar retas e curvas.
- Pelo teclado, use **Tab** para focar o tabuleiro, **setas** para mudar a casa destacada e **Espaço** para girar o trilho selecionado. Estações e casas vazias não giram.
- Conecte a estação **verde** (esquerda) à estação **dourada** (direita).
- Clique em **Testar rota** ou pressione Enter para enviar o trem.
- Se houver conexões quebradas, ajuste os trilhos e tente de novo.
- Selecione **Reiniciar partida** abaixo do tabuleiro ou pressione **R** para recomeçar. O botão também funciona em telas de toque.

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

O protótipo possui um nível, trajetórias determinísticas, desenho geométrico e trem animado. Não há sistema de pontuação online, locomotivas 3D, logística real nem salvamento de progresso. O jogo é inteiramente demonstrativo.

### Evolução

Níveis gerados, obstáculos, planejamento de tempo, novas locomotivas e suporte avançado a acessibilidade.


### Desfazer e refazer edições (novo)

- **Z** desfaz a última rotação de trilho.
- **Y** refaz a rotação desfeita.
- Se você desfizer e girar outro trilho, o histórico de refazer é descartado para evitar estados incompatíveis.
- As 100 últimas rotações ficam disponíveis para desfazer, sem armazenar histórico indefinidamente.
- Enquanto o trem estiver em movimento ou após a entrega, os comandos não alteram o tabuleiro. Reinicie com **R** para uma nova tentativa.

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
          input -->|"gira peças, testa ou reinicia"| scene
      end
      subgraph RULES["Regras do jogo web · TypeScript"]
          route("Conexões e trajeto<br/>src/rules.ts")
          history("Histórico de rotações<br/>src/history.ts")
          cursor("Cursor da grade<br/>src/board-cursor.ts")
      end
      subgraph PY["Simulação independente · Python"]
          engine("Grade e percurso<br/>core.py")
          tests("Testes de rotas<br/>tests/test_core.py")
          tests -->|"verificam o núcleo"| engine
      end
      scene -->|"valida a rota e avança o trem"| route
      scene -->|"desfaz e refaz rotações"| history
      scene -->|"move a casa destacada"| cursor
  end
    class input,scene ui
    class route,history,cursor model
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

Não há formato para salvar e carregar níveis criados pelo jogador nem editor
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
