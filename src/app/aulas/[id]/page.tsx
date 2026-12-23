import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LessonPlayer } from '@/components/lesson/lesson-player'
import { LESSONS } from '@/content/lessons'
import { WithAppData } from '@/state/app-context'

export const dynamicParams = false
export const generateStaticParams = () => LESSONS.map(({ id }) => ({ id }))

const find = async (params: PageProps<'/aulas/[id]'>['params']) => {
  const { id } = await params
  return LESSONS.find((l) => l.id === id)
}

export async function generateMetadata({ params }: PageProps<'/aulas/[id]'>): Promise<Metadata> {
  return { title: (await find(params))?.title }
}

export default async function Page({ params }: PageProps<'/aulas/[id]'>) {
  const lesson = await find(params)
  if (!lesson) notFound()
  return (
    <WithAppData>
      <LessonPlayer lesson={lesson} />
    </WithAppData>
  )
}
