import type { Metadata } from 'next'

import { SOURCE_URL } from '@/site'

export const metadata: Metadata = { title: 'Licenças' }

const CREDITS = [
  { name: 'Motor de xadrez', by: 'Stockfish.js 19.0.2 (versão lite), de Nathan Rugg e Chess.com, baseado no Stockfish', license: 'GPL 3.0', href: 'https://github.com/nmrugg/stockfish.js/tree/v19.0.2' },
  { name: 'Tablebase de finais', by: 'Serviço público do Lichess, com tabelas Syzygy de Ronald de Man', license: 'AGPL 3.0 no servidor', href: 'https://github.com/lichess-org/lila-tablebase' },
  { name: 'Problemas de xadrez', by: 'Banco aberto do Lichess', license: 'CC0 1.0', href: 'https://database.lichess.org/#puzzles' },
  { name: 'Desenho das peças', by: 'Colin M.L. Burnett (Cburnett)', license: 'CC BY-SA 3.0', href: 'https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces' },
  { name: 'Tabuleiro', by: 'react-chessboard, de Ryan Gregory', license: 'MIT', href: 'https://github.com/Clariity/react-chessboard' },
  { name: 'Regras do jogo', by: 'chess.js, de Jeff Hlywa', license: 'BSD 2-Clause', href: 'https://github.com/jhlywa/chess.js' },
  { name: 'Repetição espaçada', by: 'ts-fsrs, de Open Spaced Repetition', license: 'MIT', href: 'https://github.com/open-spaced-repetition/ts-fsrs' },
  { name: 'Fontes', by: 'Grenze, da Omnibus-Type, e Alegreya Sans, da Huerta Tipográfica', license: 'SIL OFL 1.1', href: 'https://openfontlicense.org' },
]

export default function Page() {
  return (
    <div className="max-w-2xl px-5 pt-8 md:px-0 md:pt-4">
      <h1 className="text-5xl">Licenças e créditos</h1>
      <p className="mt-4">
        Este site é software livre sob a <a className="elo" href="/LICENSE.txt">GNU GPL versão 3</a>, sem nenhuma garantia.
        O <a className="elo" href={SOURCE_URL} target="_blank" rel="noreferrer">código-fonte</a> está no GitHub.
        Os textos completos das bibliotecas estão em <a className="elo" href="/licencas-terceiros.txt">licenças de terceiros</a>.
      </p>
      <ul className="mt-6">
        {CREDITS.map((c) => (
          <li key={c.name} className="border-b border-feltro-linha py-3">
            <a className="font-bold hover:text-buxo" href={c.href} target="_blank" rel="noreferrer">{c.name}</a>
            <span className="block text-osso-fosco">{c.by}. Licença {c.license}.</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-osso-fosco">
        Nos treinos de finais, a posição do tabuleiro é enviada ao Lichess para saber o resultado exato. Nada mais é enviado.
      </p>
      <p className="mt-3 text-osso-fosco">
        O rating rapid vem da API pública do chess.com. Este site não tem vínculo com o chess.com nem com o Lichess.
      </p>
    </div>
  )
}
