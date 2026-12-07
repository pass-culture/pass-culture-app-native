import SplashScreen from 'react-native-lottie-splash-screen'

import { SplashScreenProvider, useSplashScreenContext } from 'libs/splashscreen/splashscreen'
import { renderHook, act } from 'tests/utils'

describe('useSplashScreenContext()', () => {
  it('should hide the splashscreen as soon as hideSplashScreen is called', () => {
    const { result } = renderSplashScreenHook()

    expect(result.current.isSplashScreenHidden).toBe(false)

    act(() => {
      result.current.hideSplashScreen?.()
    })

    expect(SplashScreen.hide).toHaveBeenCalledTimes(1)
    expect(result.current.isSplashScreenHidden).toBe(true)
  })
})

function renderSplashScreenHook() {
  return renderHook(useSplashScreenContext, {
    wrapper: SplashScreenProvider,
  })
}
