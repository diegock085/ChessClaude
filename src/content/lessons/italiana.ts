import type { Lesson } from '@/core/lesson/types'

const ITALIAN = 'e4 e5 Nf3 Nc6 Bc4'
const TWO_KNIGHTS = `${ITALIAN} Nf6 Ng5`

export const italiana: Lesson = {
  id: 'italiana',
  area: 'aberturas',
  title: 'Abertura Italiana',
  summary: 'O plano das brancas, a armadilha em f7 e como responder quando você tem as pretas.',
  minutes: 20,
  range: [700, 1500],
  steps: [
    {
      kind: 'explain',
      title: 'O que a Italiana quer',
      side: 'white',
      line: ITALIAN,
      arrows: ['c4f7'],
      text: [
        'Em três lances, as brancas ocupam o centro, atacam o peão de e5 e deixam o caminho livre para o roque.',
        'O bispo em c4 mira f7. No começo da partida, só o rei defende esse peão, e por isso ele é o ponto mais frágil das pretas.',
        'A posição está equilibrada. A Italiana não ganha sozinha: ela dá peças ativas e um plano fácil de lembrar.',
      ],
      claim: { cp: [-10, 60] },
    },
    {
      kind: 'play',
      title: 'Monte a Italiana',
      side: 'white',
      text: ['Jogue os três primeiros lances das brancas.'],
      moves: [
        {
          san: 'e4',
          goal: 'Ocupe o centro e abra caminho para a dama e o bispo.',
          note: 'O peão controla d5 e f5, e duas peças já podem sair.',
          accept: { d4: 'Também é um ótimo começo. Nesta aula, siga com o peão do rei.' },
        },
        { san: 'e5' },
        {
          san: 'Nf3',
          goal: 'Desenvolva uma peça que já ataque alguma coisa.',
          note: 'O cavalo ataca e5, e as pretas precisam responder a isso.',
          accept: { Nc3: 'É a Abertura Vienense, também boa. Para a Italiana, ataque o peão de e5.' },
        },
        { san: 'Nc6' },
        {
          san: 'Bc4',
          goal: 'Traga o bispo para a diagonal que aponta para f7.',
          note: 'Pronto. Falta só rocar para o rei ficar seguro.',
          accept: {
            Bb5: 'É a Ruy López, outra grande abertura. Na Italiana, o bispo para uma casa antes.',
            d4: 'É a Escocesa, que abre o centro logo. Aqui, desenvolva o bispo.',
          },
        },
      ],
    },
    {
      kind: 'explain',
      title: 'O plano tranquilo',
      side: 'white',
      setup: `${ITALIAN} Bc5`,
      line: 'c3 Nf6 d3 d6 O-O O-O',
      text: [
        'Contra {Bc5}, há um plano que serve quase sempre: c3, d3 e roque.',
        'O peão em c3 prepara d4 para mais tarde e tira a casa d4 do cavalo preto. O peão em d3 protege e4, e o bispo de c1 ganha saída.',
        'Depois do roque, as ideias naturais são {Re1}, {Nbd2} e {h3}, que impede uma peça preta de chegar a g4.',
      ],
      claim: { cp: [-10, 60] },
    },
    {
      kind: 'play',
      title: 'Arme o plano',
      side: 'white',
      setup: `${ITALIAN} Bc5`,
      text: ['Coloque os peões no lugar e proteja o rei.'],
      moves: [
        {
          san: 'c3',
          goal: 'Prepare d4 e tire a casa d4 do cavalo preto.',
          accept: {
            'O-O': 'Rocar já também é ótimo. Aqui, comece pelo peão, para treinar a ordem do plano.',
            d3: 'Também é bom, e costuma chegar à mesma posição. Comece pelo outro peão.',
          },
          mistakes: { Ng5: 'O cavalo vai para uma casa que a dama preta ataca: {Qxg5} ganha a peça.' },
        },
        { san: 'Nf6' },
        {
          san: 'd3',
          goal: 'O cavalo preto ataca e4. Defenda o peão e solte o bispo de c1.',
          accept: { d4: 'É a versão agressiva, que abre o centro na hora. É boa, mas exige mais teoria.' },
        },
        { san: 'd6' },
        {
          san: 'O-O',
          goal: 'Ponha o rei em segurança.',
          note: 'As peças têm função e o rei está protegido. Daqui, jogue {Re1}, {Nbd2} e {h3} sem pressa.',
        },
      ],
    },
    {
      kind: 'explain',
      title: 'O ataque em f7',
      side: 'white',
      setup: `${ITALIAN} Nf6`,
      line: 'Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3',
      text: [
        'Se as pretas jogam {Nf6}, o caminho da dama até g5 fica bloqueado. Então {Ng5} é possível: cavalo e bispo atacam f7 ao mesmo tempo.',
        'A resposta certa começa com {d5}. Mas, depois de {exd5}, recapturar com {Nxd5} permite o sacrifício {Nxf7}, conhecido como Ataque Fegatello.',
        'O rei preto precisa ir para e6 para segurar o cavalo de d5. As brancas têm um cavalo a menos e um ataque muito forte. Com defesa perfeita, as pretas ainda lutam; na prática, é uma posição difícil de defender.',
      ],
      claim: { cp: [60, 200] },
    },
    {
      kind: 'play',
      title: 'Puna a recaptura',
      side: 'white',
      setup: `${TWO_KNIGHTS} d5 exd5 Nxd5`,
      text: ['As pretas recapturaram em d5 com o cavalo. Encontre o ataque.'],
      moves: [
        {
          san: 'Nxf7',
          goal: 'Traga o rei preto para fora.',
          note: 'O cavalo ataca a dama e a torre, então o rei tem de capturar.',
          accept: { d4: 'Também é muito forte, e abre mais linhas antes de atacar. Aqui, treine o sacrifício direto.' },
          mistakes: {
            Bxd5: 'A dama recaptura em d5 e o seu ataque acaba.',
            Qf3: 'Boa ideia, ordem errada: a dama preta captura o cavalo de g5.',
          },
        },
        { san: 'Kxf7' },
        {
          san: 'Qf3+',
          goal: 'Dê xeque atacando também o cavalo de d5.',
          note: 'O rei só mantém o cavalo de d5 bem defendido se for para e6.',
          mistakes: {
            'Bxd5+': 'A dama preta recaptura, e você fica com uma peça a menos sem ataque.',
            'Qh5+': 'O xeque parece ativo, mas as pretas respondem {g6} atacando a dama.',
          },
        },
        { san: 'Ke6' },
        {
          san: 'Nc3',
          goal: 'O cavalo de d5 está cravado. Ataque-o mais uma vez.',
          note: 'Agora três peças atacam d5. O rei no meio do tabuleiro sofre por muitos lances.',
        },
      ],
      claim: { cp: [60, 200] },
    },
    {
      kind: 'play',
      title: 'Não aceite o presente em e5',
      side: 'white',
      setup: `${ITALIAN} Nd4`,
      text: ['As pretas avançaram o cavalo e deixaram o peão de e5 sem defesa. É uma armadilha conhecida.'],
      moves: [
        {
          san: 'Nxd4',
          goal: 'Troque a peça que as pretas moveram duas vezes.',
          note: 'As pretas gastaram dois lances com um cavalo que saiu do tabuleiro.',
          accept: {
            'O-O': 'Também é muito bom: você rocou e as pretas ainda não desenvolveram nada. Procure a troca, que é mais simples.',
          },
          mistakes: {
            Nxe5: 'É a armadilha: {Nxe5 Qg5} ataca o cavalo de e5 e o peão de g2 ao mesmo tempo.',
          },
        },
        { san: 'exd4' },
        {
          san: 'O-O',
          goal: 'Proteja o rei.',
          note: 'Você tem o rei seguro e uma peça ativa. As pretas ainda não desenvolveram nenhuma.',
          accept: { d3: 'Também é bom: solta o bispo de c1. Aqui, prefira o roque.' },
        },
      ],
      claim: { cp: [60, 180] },
    },
    {
      kind: 'explain',
      title: 'De pretas contra o ataque em f7',
      side: 'black',
      setup: TWO_KNIGHTS,
      line: 'd5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5',
      text: [
        'Você joga 1...e5, então vai enfrentar {Ng5}. A receita: feche a diagonal com {d5} e, depois de {exd5}, ataque o bispo com {Na5}.',
        'Você entrega um peão. Em troca, ganha tempo a cada lance: o bispo e o cavalo brancos recuam enquanto você avança.',
        'No fim da variante, as brancas têm um peão a mais e pouco desenvolvimento. As chances são equilibradas.',
      ],
      claim: { cp: [-100, 20] },
    },
    {
      kind: 'play',
      title: 'Defenda-se e tome a iniciativa',
      side: 'black',
      setup: TWO_KNIGHTS,
      text: ['O cavalo e o bispo atacam f7. Responda de pretas.'],
      moves: [
        {
          san: 'd5',
          goal: 'Feche a diagonal do bispo.',
          mistakes: {
            h6: 'O ataque continua: {Nxf7} ataca a dama e a torre.',
            d6: 'A diagonal segue aberta, e {Nxf7} ataca a dama e a torre.',
            Bc5: 'Deixa f7 cair. É o contra-ataque Traxler: cheio de truques, mas ruim contra boas respostas.',
          },
        },
        { san: 'exd5' },
        {
          san: 'Na5',
          goal: 'Não recapture. Ataque o bispo.',
          mistakes: { Nxd5: 'É a recaptura que permite {Nxf7}, o sacrifício que você treinou de brancas.' },
        },
        { san: 'Bb5+' },
        {
          san: 'c6',
          goal: 'Bloqueie o xeque ganhando tempo.',
          accept: { Bd7: 'É jogável, mas as brancas ficam com o peão a mais sem sofrer. Ataque o bispo.' },
        },
        { san: 'dxc6' },
        {
          san: 'bxc6',
          goal: 'Recapture atacando o bispo de novo.',
          accept: { Nxc6: 'É jogável, mas perde o ataque ao bispo. Capture com o peão.' },
        },
        { san: 'Be2' },
        {
          san: 'h6',
          goal: 'Expulse o cavalo.',
        },
        { san: 'Nf3' },
        {
          san: 'e4',
          goal: 'Expulse o cavalo outra vez.',
          note: 'Todas as peças brancas foram chutadas. Desenvolva com {Bc5} ou {Bd6} e roque.',
        },
      ],
      claim: { cp: [-100, 20] },
    },
    {
      kind: 'puzzles',
      title: 'Problemas: ataque em f2 ou f7',
      text: ['Três problemas do seu nível com o tema da aula.'],
      theme: 'attackingF2F7',
      count: 3,
    },
    {
      kind: 'engine',
      title: 'Jogue de brancas',
      side: 'white',
      setup: ITALIAN,
      goal: 'play',
      level: 'nivel',
      movesGoal: 10,
      text: ['Faça dez lances contra o Stockfish ajustado para a sua faixa. Desenvolva, roque e não deixe peças soltas.'],
      claim: { cp: [-10, 60] },
    },
    {
      kind: 'engine',
      title: 'Jogue de pretas',
      side: 'black',
      setup: ITALIAN,
      goal: 'play',
      level: 'nivel',
      movesGoal: 10,
      text: ['Agora do outro lado. {Bc5} e {Nf6} são as respostas principais; escolha uma e complete o desenvolvimento.'],
      claim: { cp: [-10, 60] },
    },
  ],
}
