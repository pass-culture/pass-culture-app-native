import mockdate from 'mockdate'
import React from 'react'

import { useRoute } from '__mocks__/@react-navigation/native'
import { render, screen } from 'tests/utils'

import { OneTimePasswordLimit } from './OneTimePasswordLimit'

const NOW_IN_SECONDS = 1_700_000_000

const renderOneTimePasswordLimit = (remainingSeconds = 3600) => {
  useRoute.mockReturnValue({
    params: { banExpirationTimestamp: NOW_IN_SECONDS + remainingSeconds },
  })

  return render(<OneTimePasswordLimit />)
}

describe('<OneTimePasswordLimit />', () => {
  beforeEach(() => {
    mockdate.set(NOW_IN_SECONDS * 1000)
  })

  it('should render correctly', async () => {
    renderOneTimePasswordLimit()

    expect(await screen.findByText('Limite d’essais atteinte')).toBeOnTheScreen()

    expect(screen).toMatchSnapshot()
  })

  it('should display the suspension message', () => {
    renderOneTimePasswordLimit()

    expect(
      screen.getByText(
        /Tu as saisi plusieurs codes incorrects d’affilée\. Par mesure de sécurité, l’accès à ton compte est suspendu pendant/
      )
    ).toBeOnTheScreen()
  })

  it.each<[number, string]>([
    [3600, '1 heure.'],
    [120, '2 minutes.'],
    [5, '5 secondes.'],
  ])(
    'should display the remaining suspension time when %i seconds remain',
    (remainingSeconds, expected) => {
      renderOneTimePasswordLimit(remainingSeconds)

      expect(screen.getByText(expected)).toBeOnTheScreen()
    }
  )

  it('should display the login and home buttons', () => {
    renderOneTimePasswordLimit()

    expect(screen.getByText('Retourner à la connexion')).toBeOnTheScreen()
    expect(screen.getByText('Aller à l’accueil')).toBeOnTheScreen()
  })
})
