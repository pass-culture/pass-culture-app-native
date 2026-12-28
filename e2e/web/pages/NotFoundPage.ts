import { Locator, Page } from '@playwright/test'

export class NotFoundPage {
  readonly title: Locator
  readonly illustration: Locator

  constructor(private readonly page: Page) {
    this.title = page.getByText(/Page introuvable/)
    // Decorative image, without accessible name: located by the test id of RemoteIllustration
    this.illustration = page.getByTestId('remote-illustration').locator('img')
  }

  async goto() {
    await this.page.goto('/page-qui-n-existe-pas')
  }
}
