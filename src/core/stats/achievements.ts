export interface AchievementInput {
  completedDays: number
  longestStreak: number
  solved: number
  /** Acertos limpos na revisão. */
  reviewed: number
  lessonsDone: number
  lessonsTotal: number
  endgamesDone: number
  endgamesTotal: number
}

export interface Achievement {
  id: string
  name: string
  how: string
  value: number
  goal: number
  earned: boolean
}

/** Calculadas dos dados salvos: nada a guardar e nada que possa divergir. */
export function achievements(i: AchievementInput): Achievement[] {
  const make = (id: string, name: string, how: string, value: number, goal: number): Achievement =>
    ({ id, name, how, value: Math.min(value, goal), goal, earned: goal > 0 && value >= goal })
  return [
    make('primeiro-treino', 'Primeiro lance', 'Complete um treino do dia.', i.completedDays, 1),
    make('semana', 'Uma semana', 'Treine 7 dias seguidos.', i.longestStreak, 7),
    make('mes', 'Um mês', 'Treine 30 dias seguidos.', i.longestStreak, 30),
    make('cem-problemas', 'Cem posições', 'Resolva 100 problemas.', i.solved, 100),
    make('revisao', 'Erro corrigido', 'Acerte 50 problemas na revisão.', i.reviewed, 50),
    make('dez-aulas', 'Bom ouvinte', 'Conclua 10 aulas.', i.lessonsDone, 10),
    make('finais', 'Finalista', 'Conclua todas as aulas de finais.', i.endgamesDone, i.endgamesTotal),
    make('todas-aulas', 'Curso completo', 'Conclua todas as aulas.', i.lessonsDone, i.lessonsTotal),
  ]
}
