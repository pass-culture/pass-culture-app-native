import { Locator, Page } from '@playwright/test'

export class OneTimePasswordPage {
  readonly heading: Locator
  readonly continueButton: Locator

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Consulte ta boîte mail' })
    this.continueButton = page.getByRole('button', { name: 'Continuer' })
  }

  async submit(oneTimePassword: string) {
    for (const [index, digit] of [...oneTimePassword].entries()) {
      await this.page.getByLabel(new RegExp(`caractère ${index + 1} sur`)).fill(digit)
    }
    await this.continueButton.click()
  }
}
