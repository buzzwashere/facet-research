/** Lowercase, without accents or surrounding punctuation, so "sao" finds "São". */
export const normalizeWord = (word: string): string =>
  word
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .toLowerCase()

/** Words as typed, without the pieces that are only punctuation. */
export const splitWords = (text: string): string[] =>
  text.split(/[\s,]+/).filter((word) => normalizeWord(word) !== '')

export const normalizeWords = (text: string): string[] => splitWords(text).map(normalizeWord)
