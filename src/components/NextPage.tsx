import { useContent } from '../i18n/LocaleContext'
import type { Page } from '../i18n/locales'
import { PageLink } from './PageLink'
import { sketch } from '../sections/story/pencil'
import './NextPage.css'

/** Seta no peso da letra de linha: a do PencilIcon, neste tamanho, vira um borrão. */
const ARROW = sketch(
  64,
  (pencil) => {
    pencil.line(
      [
        [4, 49],
        [48, 47.6],
        [92, 48],
      ],
      { loose: false },
    )
    pencil.line(
      [
        [62, 17],
        [78, 34],
        [93, 48],
        [77, 63],
        [60, 80],
      ],
      { loose: false },
    )
  },
  4.8,
)
  .map(({ d }) => d)
  .join('')

/** Convite no fim de cada página para seguir à próxima, na ordem do menu. */
export function NextPage({ page }: { page: Page }) {
  const { navigation } = useContent().site
  const item = navigation.items.find(({ anchor }) => anchor === page)
  if (!item) return null

  return (
    <nav className="next-page" aria-label={navigation.next}>
      <PageLink anchor={page} className="container next-page__link">
        <span className="next-page__hint">{navigation.next}</span>
        <span className="next-page__label">
          {item.label}
          <svg
            viewBox="0 0 96 96"
            className="next-page__arrow"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <path d={ARROW} />
          </svg>
        </span>
      </PageLink>
    </nav>
  )
}
