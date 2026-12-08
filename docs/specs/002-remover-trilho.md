# Retirar uma peça no núcleo Python

Uma peça colocada no lugar errado pode ser retirada sem reiniciar o tabuleiro fictício.

- `Puzzle.remove(at)` devolve `True` e retira apenas a peça em `at`.
- Células vazias dentro do tabuleiro devolvem `False`, sem alterar as outras peças.
- Coordenadas inválidas geram `ValueError`, sem alterar o tabuleiro.
- Após a remoção, a célula pode receber outra peça com `put`; as regras de percurso e a interface Phaser não mudam.
