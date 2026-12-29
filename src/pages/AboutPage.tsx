import { NextPage } from '../components/NextPage'
import { About } from '../sections/About'
import { Story } from '../sections/story/Story'

export function AboutPage() {
  return (
    <>
      <About titleAs="h1" />
      <Story />
      <NextPage page="experiencia" />
    </>
  )
}
