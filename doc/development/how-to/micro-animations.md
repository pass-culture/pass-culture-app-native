# Micro-animations: dev guidelines

> Generic guidelines. Implementation example: [AnimatedFavoriteIcon](../../../src/ui/components/AnimatedFavoriteIcon.tsx) (heart of the favorite button).

A micro-animation is a short animation (< 1 s) triggered by a user action on a UI element: icon pop, bounce, checkmark, toggle, fade, break…

## Which tool to choose

| Need | Tool |
| --- | --- |
| Micro-interaction on an existing icon (pop, bounce, fade, break, rotation…) | **Reanimated + DS SVG icons** |
| Simple UI transition (appearance, movement, color) | **Reanimated** (`useAnimatedStyle`, `entering`/`exiting`, or Reanimated 4 CSS animations) |
| Rich narrative illustration (success, onboarding, illustrated loading), path morphing, particles | **Lottie** |

Everything needed is already in the project: `react-native-reanimated` (v4), `react-native-worklets`, `react-native-svg` and the icons in `ui/svg/icons`.

Why not Lottie for micro-animations:

- every tweak requires a designer export, and the JSON is unreadable in review;
- the color must be patched at runtime to follow the theme ([ThemedStyledLottieView](../../../src/ui/animations/ThemedStyledLottieView.tsx));
- the animation is driven in _frames_, with web-specific workarounds;
- the rendering is not testable, since Lottie is mocked by an empty `View` in tests.

Rejected options: sprites (raster, no theming, weight), Skia (heavy dependency, web via wasm), Rive (still a designer asset).

## The model: a timeline + keyframe tracks

We reuse the After Effects / Figma model, in TypeScript:

1. **A clock**: an `elapsedTime` shared value going linearly from `0` to `duration` (ms).
2. **Tracks**: each animated property is a list of keyframes `{ at: ms, value }` (`KeyframeTrack` type).
3. **A playhead**: in `useAnimatedStyle`, `interpolateKeyframes(elapsedTime.value, track)` gives the value at the current time.

The [interpolateKeyframes.ts](../../../src/shared/animations/interpolateKeyframes.ts) helper applies a `t² (3 − 2t)` easing between two keyframes. This is exactly `cubic-bezier(0.33, 0, 0.67, 1)`, the default After Effects "Easy Ease". Before the first keyframe (or after the last one), the first (or last) value is held.

This model rather than nested `withSequence(withTiming(…))`, because:

- the animation **data** is separated from the code, so it can be reviewed and edited with a designer;
- all properties share **the same clock**, so their synchronization is guaranteed;
- a designer spec (or an existing Lottie) is transcribed directly without reinterpreting it.

### Template

```ts
// ui/animations/xxxKeyframes.ts: pure data, one track per property
export const XXX_DURATION = 400

export const xxxKeyframes = {
  iconScale: [
    { at: 0, value: 1 },
    { at: 150, value: 1.3 },
    { at: 400, value: 1 },
  ],
  iconOpacity: [
    { at: 0, value: 0 },
    { at: 100, value: 1 },
  ],
} satisfies Record<string, KeyframeTrack>
```

```tsx
// Component
const elapsedTime = useSharedValue(0)

useEffect(
  function playAnimation() {
    if (!isAnimating) return undefined
    elapsedTime.value = 0
    elapsedTime.value = withTiming(XXX_DURATION, { duration: XXX_DURATION, easing: Easing.linear })
    const timeout = setTimeout(onAnimationFinish, XXX_DURATION)
    return () => {
      clearTimeout(timeout)
      cancelAnimation(elapsedTime)
    }
  },
  [isAnimating, elapsedTime, onAnimationFinish]
)

const iconStyle = useAnimatedStyle(
  () => ({
    opacity: interpolateKeyframes(elapsedTime.value, xxxKeyframes.iconOpacity),
    transform: [{ scale: interpolateKeyframes(elapsedTime.value, xxxKeyframes.iconScale) }],
  }),
  [elapsedTime] // required for web, see below
)

return (
  <Animated.View style={iconStyle}>
    <MyIcon size={size} color={color} />
  </Animated.View>
)
```

## Rules

1. **Animate DS icons, no new assets.** Wrap the existing icon in `Animated.View`s. If a shape is missing, add it to the DS as a regular SVG.
2. **Only animate `transform` and `opacity`** on `Animated.View`s. This runs off the JS thread, and rendering is identical on iOS, Android and web. Avoid `useAnimatedProps` on SVG props (`Path`, etc.), which is less reliable on web and more expensive.
3. **One clock per animation.** No concurrent `withSequence`s that drift out of sync.
4. **Colors = theme tokens**, passed as props to the icons. Never hardcoded colors.
5. **Anchor point**: the center of the view by default. Use `transformOrigin` (e.g. `'bottom'`) as a **static** style.
6. **One layer = one `Animated.View`** with `position: 'absolute'`, to stack and independently animate several icons (e.g. a crossfade outline → filled).
7. **Duration**: 200 to 500 ms. If the element is locked during the animation (double-tap protection), anything above 600 ms must be discussed with design.
8. **Storybook**: add each micro-animation to the `Fondations/Animations` story ([Animations.stories.tsx](../../../src/ui/storybook/Animations.stories.tsx), `CodeAnimations`), where it plays in a loop on hover. This is the design review medium.

## Technique: splitting an icon into pieces

To break, open or burst an icon without a new asset:

- export the icon's path and viewBox from its file (`export const XXX_PATH`, `XXX_VIEWBOX`);
- render the icon once per piece, each copy clipped by an SVG `ClipPath` (`Defs` > `ClipPath` > `Polygon`). The polygon is data (a list of points in the viewBox), to be stored next to the keyframes;
- animate each piece via its parent `Animated.View`.

Watch out:

- **Unique `ClipPath` id per instance**: on web, SVG ids are global to the document. Use `useId()` and strip characters other than `[\w-]`, which break `url(#id)`.
- **Anti-aliasing seam** at the joint: make each piece slightly overlap the cut line (≈ 0.3 viewBox units). Outside the animation, display the whole icon.

## Pitfalls

- **Web: always pass the shared values read in `useAnimatedStyle` deps.** The web build (Vite) does not use the `react-native-worklets/plugin` Babel plugin, so Reanimated cannot detect the shared values read in the worklet. Without them as dependencies, the style is never recomputed and only the final state is displayed. This is the same convention as in [CarouselDot](../../../src/ui/components/CarouselDot/CarouselDot.tsx).
- **End of animation: a JS timer, not the `withTiming` callback.** In Jest, Reanimated is mocked: `withTiming` calls its callback synchronously and `withSequence` returns `0`. A `setTimeout(onAnimationFinish, duration)` cleared in the effect cleanup makes the end deterministic and testable.
- **Reduced motion**: `withTiming` respects the system preference (`ReduceMotion.System`) and jumps to the final state. The final state must therefore be self-sufficient.
- **Accessibility**: state must never be conveyed by the animation alone (label, `accessibilityState`…).

## Tests

- **Tracks and helpers** (pure functions) are unit tested.
- The **behavior** around the animation (element disabled during the animation, re-enabled after) is tested with fake timers: `await act(() => jest.advanceTimersByTime(DURATION))`.
- **Intermediate values** are not unit tested (Reanimated is mocked). They are checked visually in Storybook (`yarn storybook`), which runs on the web engine, and on device.

## PR checklist

- [ ] Designer spec received (duration, keyframes, anchor points, easing, colors)
- [ ] Keyframes in a dedicated data file, typed `KeyframeTrack`
- [ ] Only `transform` / `opacity`, colors from the theme
- [ ] Shared values in the deps of each `useAnimatedStyle`
- [ ] End of animation driven by a timer, tested with fake timers
- [ ] Added to the `Fondations/Animations` story
- [ ] Checked on web, iOS and Android
