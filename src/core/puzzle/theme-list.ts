export interface ThemeInfo {
  id: string
  name: string
  hint: string
}

export interface ThemeGroup {
  title: string
  themes: ThemeInfo[]
}

const t = (id: string, name: string, hint: string): ThemeInfo => ({ id, name, hint })

/** Temas oferecidos no site. Os ids são os do banco do Lichess; os textos são próprios. */
export const THEME_GROUPS: ThemeGroup[] = [
  {
    title: 'Finais',
    themes: [
      t('pawnEndgame', 'Finais de peão', 'Rei ativo, oposição e corrida para promover.'),
      t('rookEndgame', 'Finais de torre', 'Torre ativa, xeques laterais e peões passados.'),
      t('queenEndgame', 'Finais de dama', 'Xeques precisos e cuidado com o xeque perpétuo.'),
      t('bishopEndgame', 'Finais de bispo', 'Diagonais, casas da cor certa e peões distantes.'),
      t('knightEndgame', 'Finais de cavalo', 'Garfos e casas de bloqueio.'),
      t('advancedPawn', 'Peão avançado', 'Um peão perto da promoção decide a partida.'),
      t('promotion', 'Promoção', 'Levar o peão até a última casa.'),
      t('zugzwang', 'Zugzwang', 'O adversário perde porque é obrigado a jogar.'),
    ],
  },
  {
    title: 'Táticas do meio-jogo',
    themes: [
      t('hangingPiece', 'Peça pendurada', 'Uma peça sem defesa, pronta para ser capturada.'),
      t('fork', 'Garfo', 'Uma peça ataca duas ao mesmo tempo.'),
      t('pin', 'Cravada', 'A peça não pode sair sem expor outra mais valiosa.'),
      t('skewer', 'Espeto', 'A peça valiosa sai e deixa outra para trás.'),
      t('discoveredAttack', 'Ataque descoberto', 'Uma peça sai da frente e outra ataca.'),
      t('discoveredCheck', 'Xeque descoberto', 'O xeque vem da peça que estava atrás.'),
      t('doubleCheck', 'Xeque duplo', 'Dois xeques juntos: o rei tem de se mover.'),
      t('trappedPiece', 'Peça presa', 'A peça não tem casa segura para fugir.'),
      t('capturingDefender', 'Capturar o defensor', 'Elimine quem protege o alvo.'),
      t('deflection', 'Desvio', 'Force o defensor a abandonar seu posto.'),
      t('attraction', 'Atração', 'Traga uma peça para uma casa ruim.'),
      t('sacrifice', 'Sacrifício', 'Entregue material para ganhar algo maior.'),
      t('intermezzo', 'Lance intermediário', 'Um lance forte antes da recaptura esperada.'),
      t('quietMove', 'Lance silencioso', 'Sem xeque nem captura, mas com ameaça decisiva.'),
      t('defensiveMove', 'Lance defensivo', 'O único lance que segura a posição.'),
    ],
  },
  {
    title: 'Ataque ao rei',
    themes: [
      t('mateIn1', 'Mate em 1', 'Ache o lance que termina a partida.'),
      t('mateIn2', 'Mate em 2', 'Force o mate em dois lances.'),
      t('mateIn3', 'Mate em 3', 'Calcule a sequência inteira antes de jogar.'),
      t('backRankMate', 'Mate do corredor', 'O rei preso atrás dos próprios peões.'),
      t('smotheredMate', 'Mate sufocado', 'O cavalo dá mate ao rei cercado por suas peças.'),
      t('exposedKing', 'Rei exposto', 'Poucos defensores em volta do rei.'),
      t('kingsideAttack', 'Ataque na ala do rei', 'Ataque ao rei que rocou pequeno.'),
      t('attackingF2F7', 'Ataque em f2 ou f7', 'O ponto fraco do rei que não rocou.'),
    ],
  },
]

export const THEMES: ThemeInfo[] = THEME_GROUPS.flatMap((g) => g.themes)
const NAMES = new Map(THEMES.map((theme) => [theme.id, theme.name]))
/** Fases da partida: usadas na escolha dos problemas, não na lista de temas. */
export const PHASE_THEMES = ['opening', 'middlegame', 'endgame'] as const

export const themeName = (id: string): string | undefined => NAMES.get(id)
