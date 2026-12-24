import type { Lesson } from '@/core/lesson/types'

const SVESHNIKOV = 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5'
const ITALIAN = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3 h6'
const OPEN_FILE = 'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 e6 e3 Bd6 Bxd6 Qxd6 Bd3 O-O O-O Bd7'

export const atividadeDasPecas: Lesson = {
  id: 'atividade-das-pecas',
  area: 'meio-jogo',
  title: 'Atividade das peças',
  summary: 'Postos avançados, colunas abertas e a pergunta que resolve lances sem ideia.',
  minutes: 14,
  range: [800, 1600],
  steps: [
    {
      kind: 'explain',
      title: 'Qual é a sua pior peça?',
      side: 'white',
      setup: ITALIAN,
      arrows: ['b1d2'],
      text: [
        'Não há tática, ninguém está ameaçado, e você não sabe o que jogar. Faça uma pergunta: qual das minhas peças está fazendo menos?',
        'Aqui é o cavalo de b1. O bispo de b3 mira f7, a torre está em e1, o outro cavalo controla o centro.',
        'Melhorar a pior peça quase nunca é um erro, e costuma revelar o plano.',
      ],
      claim: { cp: [-10, 70] },
    },
    {
      kind: 'play',
      title: 'A viagem do cavalo',
      side: 'white',
      setup: ITALIAN,
      text: ['Leve o cavalo de b1 até perto do rei preto, sem pressa.'],
      moves: [
        { san: 'Nbd2', goal: 'Primeira parada: tire o cavalo da casa inicial.', accept: { Be3: 'Também desenvolve bem. Aqui, siga a viagem do cavalo.' } },
        { san: 'Re8' },
        { san: 'Nf1', goal: 'Segunda parada. A torre já saiu de f1 e deixou a casa livre.', accept: { Nc4: 'É outro caminho, também bom. O clássico passa por f1.' } },
        { san: 'Be6' },
        { san: 'Ng3', goal: 'Chegue à ala do rei, mirando f5 e h5.', note: 'Três lances, e a pior peça virou uma das melhores.', accept: { Be3: 'Também é bom, trocando o bispo ativo das pretas. Complete a viagem.', Bc2: 'Também é bom: evita a troca. Complete a viagem.' } },
      ],
      claim: { cp: [-20, 70] },
    },
    {
      kind: 'explain',
      title: 'O posto avançado',
      side: 'white',
      setup: SVESHNIKOV,
      marks: ['d5'],
      arrows: ['c3d5'],
      text: [
        'Um posto avançado é uma casa no campo inimigo que nenhum peão adversário pode atacar.',
        'As pretas avançaram os peões c e e, e nenhum outro peão delas consegue controlar d5. Um cavalo ali domina o tabuleiro e só sai trocado.',
      ],
      claim: { cp: [0, 90] },
    },
    {
      kind: 'play',
      title: 'Ocupe o posto',
      side: 'white',
      setup: SVESHNIKOV,
      text: ['As pretas ameaçam {b4}, com ataque duplo aos cavalos.'],
      moves: [
        {
          san: 'Nd5',
          goal: 'Salve o cavalo e ocupe a melhor casa do tabuleiro.',
          note: 'De d5, o cavalo ataca f6, e7, c7 e b6.',
          accept: { Bxf6: 'Também é uma linha principal: elimina quem disputa d5 e só depois entra.' },
          mistakes: { Be3: 'O bispo recua, e {b4} vem com ataque aos cavalos.' },
        },
      ],
      claim: { cp: [0, 90] },
    },
    {
      kind: 'play',
      title: 'Torres em colunas abertas',
      side: 'white',
      setup: OPEN_FILE,
      text: ['A coluna c não tem peões. Torres atrás dos próprios peões fazem pouco; em colunas abertas, entram no campo inimigo.'],
      moves: [
        {
          san: 'Rc1',
          goal: 'Ocupe a única coluna aberta.',
          note: 'Se der, dobre as torres. O objetivo é chegar à sétima fileira.',
          accept: {
            Qe2: 'É útil e liga as torres. Mas a coluna aberta tem prioridade.',
            h3: 'É útil. Mas a coluna aberta tem prioridade.',
            a3: 'É útil. Mas a coluna aberta tem prioridade.',
          },
        },
      ],
      claim: { cp: [0, 70] },
    },
    { kind: 'puzzles', title: 'Problemas: peça presa', text: ['Uma peça sem casas é o extremo da falta de atividade. Três problemas.'], theme: 'trappedPiece', count: 3 },
    {
      kind: 'engine',
      title: 'Melhore suas peças',
      side: 'white',
      setup: ITALIAN,
      goal: 'play',
      level: 'nivel',
      movesGoal: 12,
      text: ['Doze lances. Sempre que não houver tática, melhore a sua pior peça.'],
      claim: { cp: [-10, 70] },
    },
  ],
}
