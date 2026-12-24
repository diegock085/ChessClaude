import type { Lesson } from '@/core/lesson/types'

const BREAK = '8/ppp5/8/PPP5/6k1/8/6K1/8 w - - 0 1'

export const peoesPassados: Lesson = {
  id: 'peoes-passados',
  area: 'finais',
  title: 'Peões passados',
  summary: 'A regra do quadrado, a ruptura e o peão que distrai o rei.',
  minutes: 12,
  range: [800, 1500],
  steps: [
    {
      kind: 'explain',
      title: 'A regra do quadrado',
      side: 'white',
      start: '8/8/8/P3k3/8/8/8/K7 b - - 0 1',
      marks: ['a8', 'd8', 'd5'],
      text: [
        'Peão passado é o que não tem peões inimigos na frente nem nas colunas vizinhas. Só as peças podem detê-lo.',
        'Para saber se o rei alcança o peão, imagine um quadrado do peão até a última fileira. Para o peão de a5, os cantos são a5, a8, d8 e d5.',
        'Se o rei entra no quadrado, ele chega a tempo. Aqui jogam as pretas: {Kd6} entra, e é empate.',
      ],
      claim: { result: 'draw' },
    },
    {
      kind: 'explain',
      title: 'Um lance muda tudo',
      side: 'white',
      start: '8/8/8/P3k3/8/8/8/K7 w - - 0 1',
      line: 'a6 Kd6 a7 Kc7 a8=Q',
      text: [
        'Mesma posição, mas jogam as brancas. O peão avança, o quadrado encolhe, e o rei preto fica de fora.',
        'Com essa conta você decide em segundos se deve correr com o peão ou trazer o rei.',
      ],
      claim: { result: 'win' },
    },
    {
      kind: 'play',
      title: 'A ruptura',
      side: 'white',
      start: BREAK,
      text: ['Três peões contra três, todos travados. Os seus estão mais avançados, e isso permite criar um passado à força.'],
      moves: [
        {
          san: 'b6',
          goal: 'Sacrifique o peão do meio.',
          note: 'Qualquer captura abre o caminho de um vizinho.',
          mistakes: {
            a6: 'Abre o lado errado: as pretas capturam e param os seus peões.',
            c6: 'Abre o lado errado: as pretas capturam e param os seus peões.',
            Kf2: 'Sem a ruptura agora, as pretas jogam {b6} e fecham a porta.',
          },
        },
        { san: 'axb6' },
        {
          san: 'c6',
          goal: 'Capturaram com o peão da coluna a. Sacrifique o outro para liberar o seu.',
          note: 'Agora o peão da coluna a não tem mais ninguém na frente.',
          mistakes: { axb6: 'Recapturar desfaz a ideia: {cxb6} e não sobra peão passado.', cxb6: 'Recapturar desfaz a ideia: {cxb6} e não sobra peão passado.' },
        },
        { san: 'bxc6' },
        { san: 'a6', goal: 'Corra.', note: 'O rei preto está longe do quadrado. Um peão vale a partida.' },
      ],
      claim: { cp: [350, 1200] },
    },
    {
      kind: 'play',
      title: 'O passado distante',
      side: 'white',
      start: '8/8/5kp1/5p2/P4P2/5KP1/8/8 w - - 0 1',
      text: [
        'O seu peão da coluna a está longe dos outros. Ele não precisa promover: basta atrair o rei preto.',
      ],
      moves: [
        { san: 'a5', goal: 'Avance a isca.', accept: { Ke3: 'Também vence. Avançar a isca já obriga o rei preto a decidir.' } },
        { san: 'Ke6' },
        { san: 'Ke3', goal: 'Aproxime o rei do centro.', accept: { a6: 'Também vence. Trazer o rei junto deixa tudo mais simples.' } },
        { san: 'Kd6' },
        { san: 'Kd4', goal: 'Mantenha o rei no centro, perto dos peões pretos.', accept: { a6: 'Também vence. Com o rei em d4, a isca rende mais.' } },
        { san: 'Kc6' },
        { san: 'a6', goal: 'Force o rei a buscar o peão.', accept: { Ke5: 'Também vence, indo direto aos peões.' } },
        { san: 'Kb6' },
        {
          san: 'a7',
          goal: 'Entregue o peão para levar o rei ainda mais longe.',
          accept: { Ke5: 'Também vence: o rei preto já está longe.' },
          mistakes: { g4: 'Trocar peões agora ajuda as pretas: empate.' },
        },
        { san: 'Kxa7' },
        {
          san: 'Ke5',
          goal: 'O rei preto está na coluna a. Colha os peões.',
          note: 'Os peões da ala do rei caem, e um dos seus promove.',
        },
      ],
      claim: { result: 'win' },
    },
    {
      kind: 'puzzles',
      title: 'Problemas: peão avançado',
      text: ['Três problemas em que um peão perto da promoção decide.'],
      theme: 'advancedPawn',
      count: 3,
    },
    {
      kind: 'engine',
      title: 'Converta o passado distante',
      side: 'white',
      start: '8/8/5kp1/5p2/P4P2/5KP1/8/8 w - - 0 1',
      goal: 'win',
      level: 'maximo',
      movesGoal: 0,
      text: ['Use a isca, ganhe os peões da ala do rei e promova.'],
      claim: { result: 'win' },
    },
  ],
}
