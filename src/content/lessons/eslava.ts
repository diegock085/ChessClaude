import type { Lesson } from '@/core/lesson/types'

const SLAV = 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5'

export const eslava: Lesson = {
  id: 'eslava',
  area: 'aberturas',
  title: 'Defesa Eslava',
  summary: 'Sólida como o Gambito Recusado, mas com o bispo de c8 livre.',
  minutes: 15,
  range: [1000, 1800],
  steps: [
    {
      kind: 'explain',
      title: 'Defender sem prender o bispo',
      side: 'black',
      line: 'd4 d5 c4 c6',
      text: [
        '{c6} sustenta d5 como {e6} faria, mas deixa aberta a diagonal do bispo de c8.',
        'Há uma ideia extra: capturar em c4 e segurar o peão com b5. As brancas costumam gastar um lance para impedir isso.',
      ],
      claim: { cp: [0, 70] },
    },
    {
      kind: 'play',
      title: 'A linha principal',
      side: 'black',
      setup: 'd4 d5 c4',
      text: ['Desenvolva o bispo para fora da cadeia.'],
      moves: [
        { san: 'c6', goal: 'Defenda d5 sem fechar a diagonal.', accept: { e6: 'É o Gambito Recusado, que tem aula própria.', dxc4: 'É o Gambito Aceito. Aqui, defenda o centro.' } },
        { san: 'Nf3' },
        { san: 'Nf6', goal: 'Desenvolva.', accept: { e6: 'Também é sólido, mas fecha a diagonal do bispo.' } },
        { san: 'Nc3' },
        {
          san: 'dxc4',
          goal: 'Capture, para poder sair com o bispo em segurança.',
          note: 'Agora existe a ameaça de segurar o peão com b5.',
          accept: { e6: 'É a Semi-Eslava, também boa.', a6: 'Também é bom, preparando b5.', g6: 'Também é sólido.', Bf5: 'É jogável, mas cedo: as brancas trocam em d5 e atacam b7 com a dama. Capture em c4 antes.' },
        },
        { san: 'a4' },
        { san: 'Bf5', goal: 'Leve o bispo para fora antes de fechar com e6.', note: 'O bispo controla e4, a casa que as brancas mais querem.', accept: { e6: 'É jogável, mas prende o bispo. Ele sai antes.', Bg4: 'Também é bom, em outra diagonal.' } },
      ],
      claim: { cp: [0, 80] },
    },
    {
      kind: 'play',
      title: 'Complete o desenvolvimento',
      side: 'black',
      setup: `${SLAV} e3`,
      text: ['As brancas vão recuperar o peão. Use o tempo.'],
      moves: [
        { san: 'e6', goal: 'Com o bispo fora, feche a cadeia.' },
        { san: 'Bxc4' },
        { san: 'Bb4', goal: 'Pressione o cavalo que quer apoiar e4.', note: 'O avanço a4 deixou a casa b4 fraca para sempre.', accept: { Nbd7: 'Também é bom, em outra ordem.', Be7: 'É jogável, mas a casa b4 é melhor.' } },
        { san: 'O-O' },
        { san: 'O-O', goal: 'Proteja o rei.', accept: { Nbd7: 'Também é bom, em outra ordem.' } },
      ],
      claim: { cp: [0, 80] },
    },
    {
      kind: 'play',
      title: 'De brancas: a troca tranquila',
      side: 'white',
      setup: 'd4 d5 c4 c6',
      text: ['A Variante das Trocas evita a teoria. A posição é simétrica, e você tem um lance a mais.'],
      moves: [
        { san: 'cxd5', goal: 'Troque no centro.', accept: { Nf3: 'É a linha principal. Aqui, treine a troca.', Nc3: 'Também é bom. Aqui, treine a troca.' } },
        { san: 'cxd5' },
        { san: 'Nc3', goal: 'Desenvolva pressionando d5.', accept: { Nf3: 'Também é bom, em outra ordem.', Bf4: 'Também é bom, em outra ordem.' } },
        { san: 'Nf6' },
        { san: 'Bf4', goal: 'Bispo para fora antes de e3.', accept: { Nf3: 'Também é bom, em outra ordem.' } },
        { san: 'Nc6' },
        { san: 'e3', goal: 'Firme o centro.', note: 'Siga com {Bd3}, {Nf3}, roque e uma torre na coluna c.', accept: { Nf3: 'Também é bom, em outra ordem.' } },
      ],
      claim: { cp: [-20, 70] },
    },
    { kind: 'engine', title: 'Treino de pretas', side: 'black', setup: 'd4 d5 c4 c6 Nf3 Nf6 Nc3', goal: 'play', level: 'nivel', movesGoal: 10, text: ['Capture em c4 no momento certo e tire o bispo.'], claim: { cp: [0, 80] } },
    { kind: 'engine', title: 'Treino de brancas', side: 'white', setup: 'd4 d5 c4 c6', goal: 'play', level: 'nivel', movesGoal: 10, text: ['Escolha a troca ou a linha principal.'], claim: { cp: [0, 70] } },
  ],
}
