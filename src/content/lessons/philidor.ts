import type { Lesson } from '@/core/lesson/types'

const START = '4k3/R7/8/3KP3/8/8/8/6r1 b - - 0 1'

export const philidor: Lesson = {
  id: 'philidor',
  area: 'finais',
  title: 'Defesa de Philidor',
  summary: 'Com um peão a menos num final de torres, o empate em dois passos.',
  minutes: 12,
  range: [1000, 1700],
  steps: [
    {
      kind: 'explain',
      title: 'Metade do trabalho é a torre na sexta',
      side: 'black',
      start: START,
      line: 'Rg6',
      marks: ['a6', 'b6', 'c6', 'd6', 'e6', 'f6', 'h6'],
      text: [
        'Você tem um peão a menos, e o seu rei está na frente do peão. Isso basta para empatar, se a torre souber onde ficar.',
        'Passo um: ponha a torre na sexta fileira, na sua visão a terceira. O rei branco não consegue avançar.',
        'Enquanto o peão não passar para a sexta, apenas mova a torre de lado nessa fileira.',
      ],
      claim: { result: 'draw' },
    },
    {
      kind: 'explain',
      title: 'Quando o peão avança, xeques por trás',
      side: 'black',
      start: '4k3/7R/r7/3KP3/8/8/8/8 w - - 0 1',
      line: 'e6 Ra1 Kd6 Rd1+ Ke5 Re1+ Kf6 Rf1+',
      text: [
        'Passo dois: se o peão vai para a sexta fileira, o rei branco perde seu abrigo.',
        'Então a torre corre para a primeira fileira e dá xeques por trás. O rei branco não tem onde se esconder.',
      ],
      claim: { result: 'draw' },
    },
    {
      kind: 'play',
      title: 'Segure o empate',
      side: 'black',
      start: START,
      text: ['Aplique os dois passos.'],
      moves: [
        {
          san: 'Rg6',
          goal: 'Feche a sexta fileira para o rei branco.',
          accept: { Rb1: 'Ainda empata, com xeques por trás, mas exige mais cálculo. A sexta fileira é o caminho simples.' },
          mistakes: {
            Rg8: 'A torre fica passiva, e o rei branco avança para a sexta fileira.',
            'Rd1+': 'O xeque empurra o rei branco para onde ele quer ir.',
          },
        },
        { san: 'Rb7' },
        {
          san: 'Ra6',
          goal: 'Nada mudou. Espere, sem sair da fileira.',
          accept: { Rh6: 'Mesma ideia, outra casa da fileira. Vale igual.' },
        },
        { san: 'e6' },
        {
          san: 'Ra1',
          goal: 'O peão avançou. Hora do passo dois.',
          note: 'Longe do rei branco, a torre pode dar xeques sem ser incomodada.',
          accept: { Ra2: 'Também empata. Quanto mais longe, melhor.', Ra3: 'Também empata. Quanto mais longe, melhor.' },
          mistakes: { Rxe6: 'O rei branco recaptura, e fica torre contra nada.' },
        },
        { san: 'Kd6' },
        { san: 'Rd1+', goal: 'O rei branco ameaça mate. Não dê tempo.', mistakes: { Kf8: 'O seu rei sai do caminho, e o peão ganha.' } },
        { san: 'Ke5' },
        { san: 'Re1+', goal: 'Mais um xeque.', accept: { Rd2: 'Também empata, mas os xeques são mais seguros.' } },
        { san: 'Kf6' },
        { san: 'Rf1+', goal: 'O único lance que empata.', note: 'O rei branco só escapa dos xeques largando o peão.', mistakes: { 'Rxe6+': 'O rei branco recaptura a torre.' } },
      ],
      claim: { result: 'draw' },
    },
    {
      kind: 'puzzles',
      title: 'Problemas: finais de torre',
      text: ['Três finais de torre do seu nível.'],
      theme: 'rookEndgame',
      count: 3,
    },
    {
      kind: 'engine',
      title: 'Empate contra a torre e o peão',
      side: 'black',
      start: START,
      goal: 'draw',
      level: 'maximo',
      movesGoal: 15,
      text: ['Quinze lances de defesa. Sexta fileira primeiro; xeques por trás quando o peão avançar.'],
      claim: { result: 'draw' },
    },
  ],
}
