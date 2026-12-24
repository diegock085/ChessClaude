import type { Lesson } from '@/core/lesson/types'

const CARLSBAD = 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 Nbd7 Qc2 O-O Nf3 Re8 O-O Nf8'
const KID = 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7'

export const montarUmPlano: Lesson = {
  id: 'montar-um-plano',
  area: 'meio-jogo',
  title: 'Como montar um plano',
  summary: 'Quatro perguntas para sair da abertura sabendo o que fazer.',
  minutes: 15,
  range: [900, 1700],
  steps: [
    {
      kind: 'explain',
      title: 'Quatro perguntas',
      side: 'white',
      setup: CARLSBAD,
      text: [
        'Um plano é uma meta pequena, para os próximos cinco lances. Para achá-lo, responda em ordem.',
        'Um: algum rei está em perigo? Dois: qual peça está pior? Três: que peão ou casa do adversário é fraco? Quatro: qual avanço de peão abre o jogo a meu favor?',
        'Nesta posição, muito comum no Gambito da Dama, os reis estão seguros e as peças, bem colocadas. O plano vem das duas últimas perguntas.',
      ],
      claim: { cp: [0, 100] },
    },
    {
      kind: 'play',
      title: 'Crie uma fraqueza',
      side: 'white',
      setup: `${CARLSBAD} Rab1 a5 a3 Ng6`,
      text: [
        'Na ala da dama, dois peões brancos enfrentam três pretos. Avançar parece estranho, mas a troca deixa um peão preto fraco em c6.',
        'Esse plano se chama ataque da minoria.',
      ],
      moves: [
        {
          san: 'b4',
          goal: 'Comece o avanço preparado pela torre e pelo peão de a3.',
          accept: { Bxf6: 'É uma troca comum neste plano. Aqui, comece pelo peão.' },
        },
        { san: 'axb4' },
        { san: 'axb4', goal: 'Recapture mantendo o avanço vivo.' },
        { san: 'Bd6' },
        {
          san: 'b5',
          goal: 'Bata na cadeia preta.',
          note: 'Quando os peões se trocarem em c6, as pretas terão um peão atrasado para defender o resto da partida.',
        },
      ],
      claim: { cp: [-20, 110] },
    },
    {
      kind: 'explain',
      title: 'Centro fechado: jogue para onde seus peões apontam',
      side: 'black',
      setup: `${KID} Ne1 Nd7`,
      line: 'Be3 f5 f3 f4 Bf2 g5',
      text: [
        'Na Índia do Rei, o centro está travado. Sem linhas abertas, os ataques vêm pelas alas, com peões na frente.',
        'Os peões pretos em d6 e e5 apontam para a ala do rei. As pretas avançam f5, f4 e g5, até contra o próprio roque, porque o centro fechado protege o rei.',
        'As brancas fazem o mesmo do outro lado, com c5. Vence quem chega primeiro.',
      ],
      claim: { cp: [0, 250] },
    },
    {
      kind: 'play',
      title: 'Avance com as pretas',
      side: 'black',
      setup: `${KID} Ne1 Nd7 Be3`,
      text: ['Execute o plano.'],
      moves: [
        { san: 'f5', goal: 'Ataque a cadeia branca do lado em que você tem espaço.', accept: { a5: 'Atrasa o plano branco, e também é bom. Mas comece o seu.' } },
        { san: 'f3' },
        { san: 'f4', goal: 'Ganhe espaço atacando o bispo.', accept: { a5: 'É um bom freio. Aqui, ganhe tempo com o bispo atacado.' } },
        { san: 'Bf2' },
        { san: 'g5', goal: 'Traga mais um peão.', note: 'O próximo passo é {g4}, para abrir linhas perto do rei branco.', accept: { a5: 'É um bom freio. Aqui, siga com o ataque.', h5: 'Mesma ideia, em outra ordem.' } },
      ],
      claim: { cp: [0, 250] },
    },
    {
      kind: 'play',
      title: 'Mais desenvolvido? Bata no meio',
      side: 'black',
      setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3 h6 Nbd2 Re8 Nf1 Be6 Bc2',
      text: ['As brancas gastaram lances com cavalo e bispo. Suas peças estão todas prontas.'],
      moves: [
        {
          san: 'd5',
          goal: 'Você está mais desenvolvido. Abra o centro.',
          note: 'Quem tem peças mais ativas ganha com linhas abertas.',
        },
      ],
      claim: { cp: [-60, 60] },
    },
    { kind: 'puzzles', title: 'Problemas: lance silencioso', text: ['Um plano às vezes cabe num lance sem xeque nem captura. Três problemas.'], theme: 'quietMove', count: 3 },
    {
      kind: 'engine',
      title: 'Aplique o ataque da minoria',
      side: 'white',
      setup: CARLSBAD,
      goal: 'play',
      level: 'nivel',
      movesGoal: 12,
      text: ['Prepare b4 e b5 com {Rab1}. Antes de cada lance, repita as quatro perguntas.'],
      claim: { cp: [0, 100] },
    },
  ],
}
