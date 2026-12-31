import type { Project } from '../content/schema'

/** Telefone legível a partir do link do WhatsApp: wa.me/5548996994413 vira +55 48 99699-4413. */
export function phoneFromWhatsapp(url: string): string {
  const { hostname, pathname, searchParams } = new URL(url)
  const source = hostname === 'wa.me' ? pathname.replaceAll('/', '') : searchParams.get('phone')
  // Links curtos (wa.me/message/AB12) não têm número: melhor nenhum telefone do que um falso.
  const digits = /^\s*\+?\d{8,15}$/.test(source ?? '') ? source!.replace(/\D/g, '') : ''
  const brazilian = digits.match(/^55(\d{2})(\d{4,5})(\d{4})$/)
  if (brazilian) return `+55 ${brazilian[1]} ${brazilian[2]}-${brazilian[3]}`
  return digits && `+${digits}`
}

/** Endereço por extenso, sem o que não ajuda a ler: protocolo, www e barra final. */
export function readableUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}

const significantWords = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((word) => word.length > 2)

/**
 * Destaques levam solução e resultado, que sai quando só repete palavras da solução. Os outros levam
 * só o resumo, para o currículo caber em duas páginas.
 */
export function projectText({ featured, summary, solution, result }: Project): string {
  if (!featured) return summary
  const known = new Set(significantWords(solution))
  const words = significantWords(result)
  const repeated = words.filter((word) => known.has(word)).length
  return repeated / words.length > 0.6 ? solution : `${solution} ${result}`
}

/** Junta frases do conteúdo, que nem sempre terminam em ponto. */
export function sentences(...parts: (string | undefined)[]): string {
  return parts
    .filter((part): part is string => Boolean(part?.trim()))
    .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`))
    .join(' ')
}
