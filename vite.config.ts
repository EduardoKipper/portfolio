import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * No servidor de desenvolvimento o currículo é gerado na hora, com o conteúdo atual.
 * No build quem grava o PDF é scripts/prerender.mjs.
 */
function resumePdf(): Plugin {
  return {
    name: 'resume-pdf',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = request.url?.split('?')[0]
        if (!path?.endsWith('.pdf')) return next()
        try {
          const { getContent } = await server.ssrLoadModule('/src/i18n/content.ts')
          const { locales } = await server.ssrLoadModule('/src/i18n/locales.ts')
          const locale = locales.find((candidate: string) => {
            const { resume } = getContent(candidate).site
            return !resume.file && path === `${server.config.base}${resume.fileName}`
          })
          if (!locale) return next()
          const { buildResume } = await server.ssrLoadModule('/src/resume/buildResume.ts')
          const pdf = await buildResume(locale, { siteUrl: process.env.SITE_URL || undefined })
          response.setHeader('Content-Type', 'application/pdf')
          response.setHeader('Cache-Control', 'no-store')
          response.end(pdf)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // BASE_PATH serve para publicar o site num subcaminho; em edukipper.dev não é definido.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), resumePdf()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // As páginas têm milhares de traços, e o jsdom monta cada um: folga para máquinas ocupadas.
    testTimeout: 30_000,
    // Cada processo monta páginas inteiras. Um por núcleo esgota a máquina, e parte nem inicia.
    maxWorkers: 4,
  },
})
