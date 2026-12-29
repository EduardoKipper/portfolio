import { NextPage } from '../components/NextPage'
import { Education } from '../sections/Education'
import { Experience } from '../sections/Experience'
import { Skills } from '../sections/Skills'

export function ExperiencePage() {
  return (
    <>
      <Experience titleAs="h1" />
      <Skills />
      <Education />
      <NextPage page="contato" />
    </>
  )
}
