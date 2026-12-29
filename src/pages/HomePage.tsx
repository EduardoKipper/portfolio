import { NextPage } from '../components/NextPage'
import { Hero } from '../sections/Hero'
import { Highlights } from '../sections/Highlights'
import { StoryTeaser } from '../sections/story/StoryTeaser'

export function HomePage() {
  return (
    <>
      <Hero />
      <Highlights />
      <StoryTeaser />
      <NextPage page="projetos" />
    </>
  )
}
