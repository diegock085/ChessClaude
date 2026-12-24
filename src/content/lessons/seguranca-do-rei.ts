import type { Lesson } from '@/core/lesson/types'

const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5'

export const segurancaDoRei: Lesson = {
  id: 'seguranca-do-rei',
  area: 'meio-jogo',
  title: 'Segurança do rei',
  summary: 'Rocar a tempo, atacar o rei no centro e evitar o mate do corredor.',
  minutes: 15,
  range: [700, 1500],
  steps: [
    {
      kind: 'explain',
      title: 'O rei no centro é um alvo',
      side: 'white',
      setup: OPERA,
      text: [
        'Esta posição vem de uma partida famosa: Paul Morphy contra dois adversários que jogavam em dupla, na Ópera de Paris, em 1858.',
        'As pretas têm o mesmo material, mas o rei continua em e8 e ainda falta muito para rocar. As brancas têm quatro peças prontas.',
        'Quando você está mais desenvolvido e o rei inimigo não rocou, abra linhas. Mesmo que custe material.',
      ],
      claim: { cp: [250, 700] },
    },
    {
      kind: 'play',
      title: 'Morphy na Ópera',
      side: 'white',
      setup: OPERA,
      text: ['As pretas atacaram o seu bispo. Jogue como Morphy.'],
      moves: [
        {
          san: 'Nxb5',
          goal: 'Não recue. Abra a diagonal até o rei preto.',
          note: 'Um cavalo por dois peões e linhas abertas contra um rei parado.',
          mistakes: { Be2: 'Recuar dá às pretas o tempo de que precisam para se organizar.' },
        },
        { san: 'cxb5' },
        { san: 'Bxb5+', goal: 'Entre com xeque.', mistakes: { 'Qxb5+': 'As pretas oferecem a troca de damas em d7 e respiram. Ataque com o bispo.' } },
        { san: 'Nbd7' },
        {
          san: 'O-O-O',
          goal: 'Proteja o rei e traga uma torre para o ataque no mesmo lance.',
          note: 'O cavalo de d7 está cravado e agora sofre outro ataque.',
        },
        { san: 'Rd8' },
        { san: 'Rxd7', goal: 'Elimine o defensor.', note: 'A outra torre ocupa o lugar logo em seguida.' },
        { san: 'Rxd7' },
        { san: 'Rd1', goal: 'Traga a última peça.', note: 'Todas as peças brancas atacam. As pretas ainda têm bispo e torre parados na ala do rei.' },
        { san: 'Qe6' },
        { san: 'Bxd7+', goal: 'Abra a coluna d.' },
        { san: 'Nxd7' },
        { san: 'Qb8+', goal: 'Entregue a dama para desviar o cavalo.', note: 'É o desvio: o cavalo é o único que defende d8.' },
        { san: 'Nxb8' },
        { san: 'Rd8#', goal: 'Dê mate.', note: 'Só restaram torre e bispo, e foi o bastante.' },
      ],
    },
    {
      kind: 'play',
      title: 'O corredor',
      side: 'white',
      start: '6k1/5ppp/8/8/8/8/r4PPP/1R4K1 w - - 0 1',
      text: ['Rocar não resolve tudo. O rei preto está protegido pelos peões e, ao mesmo tempo, preso por eles.'],
      moves: [
        { san: 'Rb8#', goal: 'Termine a partida.', note: 'Mate do corredor. Repare que as brancas corriam o mesmo risco.' },
      ],
    },
    {
      kind: 'explain',
      title: 'Uma janela para o rei',
      side: 'white',
      start: '6k1/5ppp/8/8/8/8/r4PPP/1R4K1 b - - 0 1',
      line: 'h6',
      text: [
        'A mesma posição, com as pretas para jogar. {h6} abre uma casa de fuga em h7, e o mate desaparece.',
        'Faça essa janela quando as torres deixarem a última fileira e você tiver um lance livre. Antes disso, não mexa nos peões do roque sem motivo: cada avanço cria um ponto fraco.',
      ],
      claim: { cp: [-120, 120] },
    },
    { kind: 'puzzles', title: 'Problemas: mate do corredor', text: ['Três mates na última fileira.'], theme: 'backRankMate', count: 3 },
    { kind: 'puzzles', title: 'Problemas: rei exposto', text: ['Três ataques contra reis com pouca defesa.'], theme: 'exposedKing', count: 3 },
    {
      kind: 'engine',
      title: 'Continue o ataque',
      side: 'white',
      setup: `${OPERA} Nxb5 cxb5 Bxb5+ Nbd7 O-O-O`,
      goal: 'keep',
      level: 'nivel',
      movesGoal: 8,
      text: ['O adversário agora pode variar. Mantenha a vantagem por oito lances, trazendo todas as peças.'],
      claim: { cp: [350, 1000] },
    },
  ],
}
