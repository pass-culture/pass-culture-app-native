import { Locator, Page } from '@playwright/test'

export class ProfilePage {
  readonly logoutButton: Locator

  constructor(private readonly page: Page) {
    this.logoutButton = page.getByRole('button', { name: 'Déconnexion' })
  }
}
