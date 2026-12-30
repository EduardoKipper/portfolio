import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// O jsdom não implementa rolagem; o ScrollRestoration do React Router a usa.
if (typeof window !== 'undefined') {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = vi.fn()

  // O jsdom ainda não implementa os métodos do <dialog>, usados pela busca rápida.
  const dialog = window.HTMLDialogElement?.prototype
  if (dialog && !dialog.showModal) {
    dialog.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    dialog.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
}

// O padrão do waitFor é 1 s: pouco para animações quadro a quadro numa máquina ocupada.
configure({ asyncUtilTimeout: 10_000 })

afterEach(() => {
  cleanup()
})
