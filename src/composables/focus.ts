import { nextTick } from 'vue'

/**
 * Keyboard users lose their place when the control they just used disappears,
 * such as the X on a filter chip. Call this after such a change. It focuses
 * `find()`, or else the results or the page, and does nothing if focus is fine.
 */
export async function focusIfLost(find?: () => HTMLElement | null | undefined) {
  await nextTick()
  if (document.activeElement && document.activeElement !== document.body) return
  const wanted = find?.()
  if (wanted) wanted.focus()
  else focusRegion('results') || focusRegion('main')
}

/** Moves focus to a page region without scrolling. False if the page does not have it. */
export function focusRegion(id: string): boolean {
  const region = document.getElementById(id)
  region?.focus({ preventScroll: true })
  return region !== null
}

/**
 * Focuses the first control in a popup, once it is on screen and can take focus.
 * Gives up if the user moves on in the meantime.
 */
export function focusInside(id: string, attempts = 20, from = document.activeElement) {
  if (document.activeElement !== from) return
  const box = document.getElementById(id)
  const target =
    box?.querySelector<HTMLElement>('input[type=radio]:checked') ??
    box?.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled)')
  target?.focus()
  if ((!target || document.activeElement !== target) && attempts > 0)
    requestAnimationFrame(() => focusInside(id, attempts - 1, from))
}
