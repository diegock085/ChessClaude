/** Famílias como aparecem nos endereços do chess.com. O prefixo mais longo vence. */
const FAMILIES: Record<string, string> = {
  'Alekhines-Defense': 'Defesa Alekhine',
  'Benoni-Defense': 'Benoni',
  'Birds-Opening': 'Abertura Bird',
  'Bishops-Opening': 'Abertura do Bispo',
  'Blackmar-Diemer-Gambit': 'Gambito Blackmar-Diemer',
  'Caro-Kann-Defense': 'Caro-Kann',
  'Center-Game': 'Jogo do Centro',
  'Danish-Gambit': 'Gambito Dinamarquês',
  'Dutch-Defense': 'Defesa Holandesa',
  'English-Opening': 'Inglesa',
  'Englund-Gambit': 'Gambito Englund',
  'Four-Knights-Game': 'Quatro Cavalos',
  'French-Defense': 'Francesa',
  'Giuoco-Piano-Game': 'Italiana',
  'Grunfeld-Defense': 'Defesa Grünfeld',
  'Indian-Game': 'Defesa Índia',
  'Italian-Game': 'Italiana',
  'Kings-Gambit': 'Gambito do Rei',
  'Kings-Indian-Defense': 'Índia do Rei',
  'Kings-Pawn-Opening': 'Peão do Rei',
  'London-System': 'Sistema Londres',
  'Modern-Defense': 'Defesa Moderna',
  'Nimzo-Indian-Defense': 'Nimzo-Índia',
  'Nimzowitsch-Defense': 'Defesa Nimzowitsch',
  'Petrovs-Defense': 'Petrov',
  'Philidor-Defense': 'Defesa Philidor',
  'Pirc-Defense': 'Defesa Pirc',
  'Ponziani-Opening': 'Ponziani',
  'Queens-Gambit': 'Gambito da Dama',
  'Queens-Gambit-Accepted': 'Gambito da Dama Aceito',
  'Queens-Gambit-Declined': 'Gambito da Dama Recusado',
  'Queens-Indian-Defense': 'Índia da Dama',
  'Queens-Pawn-Opening': 'Peão da Dama',
  'Reti-Opening': 'Réti',
  'Ruy-Lopez-Opening': 'Ruy López',
  'Scandinavian-Defense': 'Escandinava',
  'Scotch-Game': 'Escocesa',
  'Semi-Slav-Defense': 'Semi-Eslava',
  'Sicilian-Defense': 'Siciliana',
  'Slav-Defense': 'Eslava',
  'Three-Knights-Opening': 'Três Cavalos',
  'Trompowsky-Attack': 'Ataque Trompowsky',
  'Vienna-Game': 'Vienense',
}
const PREFIXES = Object.keys(FAMILIES).sort((a, b) => b.length - a.length)
/** Para famílias fora da lista: o nome vai até a primeira palavra destas. */
const FAMILY_END = /^(.*?-(?:Defense|Opening|Game|Gambit|Attack|System))(?:-|$)/

export function openingName(slug: string): string {
  const prefix = PREFIXES.find((p) => slug === p || slug.startsWith(`${p}-`))
  if (prefix) return FAMILIES[prefix]!
  const words = slug.replace(/-?\d.*$/, '')
  return (FAMILY_END.exec(words)?.[1] ?? words).replaceAll('-', ' ')
}
