// Web only: loads a new page. Kept in its own module so tests can mock it, as jsdom does not allow spying on window.location
export const redirectToUrl = (url: string | URL): void => {
  globalThis.window.location.assign(url)
}
