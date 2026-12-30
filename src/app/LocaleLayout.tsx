import { LazyMotion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { CommandPalette } from '../components/CommandPalette'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { PencilDefs } from '../components/PencilDefs'
import { DocumentHead } from './DocumentHead'
import type { LayoutContext } from './layoutContext'
import { getContent } from '../i18n/content'
import { LocaleContext } from '../i18n/LocaleContext'
import { htmlLang, type Locale } from '../i18n/locales'
import { wakeAudio } from '../lib/audio'
import { isPaletteShortcut } from '../lib/shortcut'

/** O jogo só é baixado por quem acorda o dragão. */
const DragonGame = lazy(() =>
  import('../dragon/DragonGame').then((module) => ({ default: module.DragonGame })),
)

const loadMotionFeatures = () => import('../lib/motionFeatures').then((module) => module.default)

interface LocaleLayoutProps {
  locale: Locale
}

export function LocaleLayout({ locale }: LocaleLayoutProps) {
  const { site } = getContent(locale)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const [dragonAwake, setDragonAwake] = useState(false)
  const wakeDragon = useCallback(() => {
    wakeAudio()
    setDragonAwake(true)
  }, [])
  const [afterDragon, setAfterDragon] = useState<string | null>(null)

  useEffect(() => {
    document.documentElement.lang = htmlLang[locale]
  }, [locale])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isPaletteShortcut(event)) return
      event.preventDefault()
      setPaletteOpen((open) => !open)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <LocaleContext value={locale}>
      {/* Com "user", as animações do Motion respeitam prefers-reduced-motion. */}
      <LazyMotion features={loadMotionFeatures} strict>
        <MotionConfig reducedMotion="user">
          <PencilDefs />
          <a className="skip-link" href="#conteudo">
            {site.skipToContent}
          </a>
          <Header onOpenPalette={openPalette} />
          <main id="conteudo" tabIndex={-1}>
            <Outlet context={{ openPalette } satisfies LayoutContext} />
          </main>
          <Footer onWakeDragon={wakeDragon} afterDragon={afterDragon} />
          <CommandPalette open={paletteOpen} onClose={closePalette} onWakeDragon={wakeDragon} />
          {dragonAwake && (
            <Suspense>
              <DragonGame
                locale={locale}
                onClose={() => setDragonAwake(false)}
                onEnd={setAfterDragon}
              />
            </Suspense>
          )}
          <ScrollRestoration />
          <DocumentHead />
        </MotionConfig>
      </LazyMotion>
    </LocaleContext>
  )
}
