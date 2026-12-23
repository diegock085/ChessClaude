import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="px-5 py-10 md:px-0">
      <h1 className="text-4xl">Esta página não existe</h1>
      <Link href="/" className="botao botao-principal mt-6">Voltar ao início</Link>
    </div>
  )
}
