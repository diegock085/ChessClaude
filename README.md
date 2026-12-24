# Chess Claude

Site pessoal de treino de xadrez, em português: treino diário de 15 minutos, aulas interativas, problemas do seu nível, treino por tema, rodadas contra o relógio, problemas tirados das suas partidas e revisão dos erros com repetição espaçada, além de sequência, nível e evolução. Sem login e sem banco de dados: o progresso fica no navegador, com backup em arquivo.

## Rodar

Requer Node 24.

```
npm install
npm run dev
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm test` | Testes da lógica |
| `npm run test:coverage` | Testes com cobertura |
| `npm run test:e2e` | Build e testes no navegador (antes: `npx playwright install chromium webkit`) |
| `npm run typecheck` e `npm run lint` | Tipos e estilo |
| `npm run puzzles:build` | Gera `public/puzzles` a partir do banco do Lichess (baixa cerca de 311 MB para `.cache`) |
| `npm run puzzles:verify` | Confere todas as sequências geradas |
| `npm run lessons:verify` | Confere as aulas com chess.js, Stockfish e tablebase, e salva as avaliações em `scripts/data` (o build repete a conferência sem rede) |
| `npm run licenses:build` | Atualiza os textos de licença após mudar dependências |

## Organização

- `src/core`: regras puras (treino do dia, aulas, problemas, rating Glicko-2, revisão, notação), sem React nem navegador
- `src/content/lessons`: aulas como dados tipados
- `src/services`: Stockfish, tablebase, chess.com, armazenamento local e carregamento de problemas
- `src/components` e `src/app`: telas
- `scripts`: geração e verificação dos problemas e das aulas
- `public/engine`: Stockfish.js 19.0.2 lite, sem modificações

## Licença

GPL-3.0. Motor [Stockfish.js](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) (GPL-3.0). Problemas do [Lichess](https://database.lichess.org) (CC0). Peças de Colin M.L. Burnett (CC BY-SA 3.0). Demais créditos na tela Licenças. Projeto pessoal, sem vínculo com o chess.com, o Lichess ou a Anthropic.
