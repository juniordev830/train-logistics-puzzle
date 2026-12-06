# Instalação reprodutível do protótipo Phaser

Fixar no repositório a árvore resolvida de dependências do jogo. Checkout limpo
deve aceitar `npm ci --ignore-scripts` e executar a mesma suíte e build
usados na CI, sem resolver versões novas nem reescrever o lockfile.

- Preservar as faixas declaradas no package.json, os testes e o workflow Python.
- Validar em Node.js 22, sem reutilizar a pasta node_modules.
- Verificar que testes TypeScript, build e instalação terminam sem scripts de
  dependências. O navegador não faz parte da validação deste ajuste de CI.
