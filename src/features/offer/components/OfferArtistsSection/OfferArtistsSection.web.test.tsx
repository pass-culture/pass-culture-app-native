import React from 'react'

import { ArtistType, CategoryIdEnum, SubcategoryIdEnum } from 'api/gen'
import { OfferArtistsSection } from 'features/offer/components/OfferArtistsSection/OfferArtistsSection'
import { act, fireEvent, render, screen } from 'tests/utils/web'

describe('<OfferArtistsSection /> on web', () => {
  let resizeObserverCallback: (entries: ResizeObserverEntry[]) => void

  beforeAll(() => {
    global.ResizeObserver = jest.fn().mockImplementation((callback) => {
      resizeObserverCallback = callback
      return {
        observe: jest.fn(),
        disconnect: jest.fn(),
        unobserve: jest.fn(),
      }
    })
  })

  const renderOfferArtistsSection = (isDesktopViewport = false) =>
    render(
      <OfferArtistsSection
        artists={[
          { id: '1', name: 'Actor', role: ArtistType.film_actor },
          { id: '2', name: 'Director', role: ArtistType.film_director },
        ]}
        offerCategoryId={CategoryIdEnum.CINEMA}
        offerSubcategoryId={SubcategoryIdEnum.SEANCE_CINE}
        offerId={1}
        onPlaylistItemPress={jest.fn()}
      />,
      { theme: { isDesktopViewport } }
    )

  it('should show a next button and scroll when filters overflow', async () => {
    renderOfferArtistsSection()

    const filterButtons = screen.getByTestId('filterButtons')
    const filterButtonsContent = filterButtons.firstElementChild
    if (!(filterButtonsContent instanceof HTMLElement)) {
      throw new Error('Filter buttons content is missing')
    }

    Object.defineProperties(filterButtons, {
      clientWidth: { configurable: true, value: 100 },
      offsetWidth: { configurable: true, value: 100 },
      scrollLeft: { configurable: true, writable: true, value: 0 },
      scrollWidth: { configurable: true, value: 300 },
    })
    Object.defineProperties(filterButtonsContent, {
      offsetWidth: { configurable: true, value: 300 },
    })
    const createResizeEntry = (target: HTMLElement): ResizeObserverEntry => ({
      target,
      contentRect: {
        width: target.offsetWidth,
        height: 36,
        top: 0,
        left: 0,
        right: target.offsetWidth,
        bottom: 36,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      },
      borderBoxSize: [],
      contentBoxSize: [],
      devicePixelContentBoxSize: [],
    })
    await act(async () => {
      resizeObserverCallback([
        createResizeEntry(filterButtons),
        createResizeEntry(filterButtonsContent),
      ])
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    const nextButton = await screen.findByLabelText('Faire défiler les filtres vers la droite')
    const scrollTo = jest.spyOn(filterButtons, 'scrollTo')
    fireEvent.click(nextButton)

    expect(scrollTo).toHaveBeenCalledWith({ x: 100, animated: true })

    filterButtons.scrollLeft = 100
    fireEvent.scroll(filterButtons)

    const previousButton = screen.getByLabelText('Faire défiler les filtres vers la gauche')
    fireEvent.click(previousButton)

    expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true })
  })
})
