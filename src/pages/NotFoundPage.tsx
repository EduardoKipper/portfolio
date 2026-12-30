import { Link } from 'react-router'
import { PaperPattern } from '../components/PaperCut'
import { PencilIcon } from '../components/PencilIcon'
import { useContent, useLocale } from '../i18n/LocaleContext'
import { homePath } from '../i18n/locales'
import { Bush, Leaves, Marks } from '../sections/story/Bush'
import { farGround, looseLeaves } from '../sections/story/bushShapes'
import fox from './fox.webp'
import './NotFoundPage.css'

/** Página que não existe. A raposa que sai da moita é um desenho a lápis do Eduardo, de 2020. */
export function NotFoundPage() {
  const locale = useLocale()
  const { site } = useContent()

  return (
    <section className="not-found">
      <div className="container not-found__inner">
        {/* O código é só desenho: a frase abaixo já diz tudo. */}
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1 className="not-found__title">{site.notFound.title}</h1>
        <Link to={homePath(locale)} className="button button--primary button--large">
          <PencilIcon name="arrow-left" />
          {site.notFound.backHome}
        </Link>
        <Bush
          className="not-found__bush"
          width={690}
          behind={
            <>
              <PaperPattern id="moita-papel" tile={430} />
              <polygon
                points="300,8 414,34 502,112 528,226 494,330 440,384 120,384 74,300 82,176 138,78 214,24"
                fill="url(#moita-papel)"
              />
              <Marks of={farGround} />
              <image href={fox} x="400" y="122" width="282" height="272" />
            </>
          }
        >
          <Leaves of={looseLeaves} />
        </Bush>
      </div>
    </section>
  )
}
