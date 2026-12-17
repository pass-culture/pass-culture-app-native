import { expect, test } from '../../fixtures'

test.describe('login with a one-time password', { tag: '@smoke' }, () => {
  test.skip(
    !process.env.E2E_OTP_ENABLED,
    'Needs the ENABLE_OTP feature flag and the /e2e/otp/challenge route on staging'
  )

  test('a beneficiary user can log in with their password then the code received by email', async ({
    loginPage,
    oneTimePasswordPage,
    oneTimePassword,
    navigationBar,
    profilePage,
    beneficiaryUser,
  }) => {
    await loginPage.goto()
    await loginPage.login(beneficiaryUser.email, process.env.E2E_USER_PASSWORD ?? '')
    await expect(oneTimePasswordPage.heading).toBeVisible()

    await oneTimePasswordPage.submit(await oneTimePassword.waitForCode())

    await expect(oneTimePasswordPage.heading).toBeHidden()

    await navigationBar.goToProfile()

    await expect(profilePage.logoutButton).toBeVisible()
  })
})
