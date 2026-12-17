import { APIResponse, expect, Page, test as base } from '@playwright/test'

import {
  deactivateOffer,
  generateBeneficiaryUser,
  generateCinemaOffer,
  requestOneTimePassword,
} from './helpers/e2eApi'
import { BookingPage } from './pages/BookingPage'
import { CookieBanner } from './pages/CookieBanner'
import { FavoritesPage } from './pages/FavoritesPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NavigationBar } from './pages/NavigationBar'
import { OfferPage } from './pages/OfferPage'
import { OneTimePasswordPage } from './pages/OneTimePasswordPage'
import { ProfilePage } from './pages/ProfilePage'
import { SearchPage } from './pages/SearchPage'
import { SignupPage } from './pages/SignupPage'

type BeneficiaryUser = {
  email: string
  confirmationPath: string
}

type CinemaOffer = {
  id: number
  name: string
}

type OneTimePassword = {
  waitForCode: () => Promise<string>
}

type Fixtures = {
  homePage: HomePage
  navigationBar: NavigationBar
  searchPage: SearchPage
  favoritesPage: FavoritesPage
  loginPage: LoginPage
  oneTimePasswordPage: OneTimePasswordPage
  profilePage: ProfilePage
  signupPage: SignupPage
  offerPage: OfferPage
  bookingPage: BookingPage
  beneficiaryUser: BeneficiaryUser
  authenticatedPage: Page
  cinemaOffer: CinemaOffer
  oneTimePassword: OneTimePassword
}

export const test = base.extend<Fixtures>({
  homePage: async ({ page }, use) => {
    const homePage = new HomePage(page)
    await homePage.goto()
    await new CookieBanner(page).acceptAll()
    await use(homePage)
  },
  navigationBar: async ({ page }, use) => {
    await use(new NavigationBar(page))
  },
  searchPage: async ({ page }, use) => {
    await use(new SearchPage(page))
  },
  favoritesPage: async ({ page }, use) => {
    await use(new FavoritesPage(page))
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page))
  },
  oneTimePasswordPage: async ({ page }, use) => {
    await use(new OneTimePasswordPage(page))
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page))
  },
  signupPage: async ({ page }, use) => {
    await use(new SignupPage(page))
  },
  offerPage: async ({ page }, use) => {
    await use(new OfferPage(page))
  },
  bookingPage: async ({ page }, use) => {
    await use(new BookingPage(page))
  },

  beneficiaryUser: async ({ request }, use) => {
    const user = await generateBeneficiaryUser(request)
    await use({ email: user.email, confirmationPath: user.confirmationPath })
  },

  authenticatedPage: async ({ page, beneficiaryUser }, use) => {
    await page.goto(beneficiaryUser.confirmationPath)
    await new CookieBanner(page).acceptAll()
    await page.getByRole('link', { name: 'On y va !' }).click()
    await use(page)
  },

  cinemaOffer: async ({ request }, use) => {
    const offer = await generateCinemaOffer(request)
    await use(offer)
    await deactivateOffer(request, offer.id)
  },

  oneTimePassword: async ({ page }, use) => {
    let unreadResponse: APIResponse | undefined

    // Le jeton est à usage unique : la demande d'origine ne doit donc pas partir aussi.
    await page.route('**/native/v3/otp/challenge', async (route) => {
      const response = await requestOneTimePassword(page.request, route.request().postDataJSON())
      await route.fulfill({ response })
      unreadResponse = response
    })

    await use({
      waitForCode: async () => {
        await expect
          .poll(() => unreadResponse?.status(), { message: 'one-time password', timeout: 15_000 })
          .toBe(200)
        const body = await unreadResponse?.json()
        unreadResponse = undefined
        return body.otp
      },
    })
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  },
})

export { expect } from '@playwright/test'
