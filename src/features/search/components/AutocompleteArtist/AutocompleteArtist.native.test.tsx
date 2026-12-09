import { Hit } from 'algoliasearch/lite'
import { BaseHit } from 'instantsearch.js'
import React from 'react'

import { AutocompleteArtist } from 'features/search/components/AutocompleteArtist/AutocompleteArtist'
import { mockArtistHits } from 'features/search/fixtures/algolia'
import { render, screen, userEvent } from 'tests/utils'

let mockHits: Hit<BaseHit>[] = []
let mockSendEvent = jest.fn()
jest.mock('react-instantsearch-core', () => ({
  useInfiniteHits: () => ({
    hits: mockHits,
    sendEvent: mockSendEvent,
  }),
}))
const user = userEvent.setup()
jest.useFakeTimers()

describe('AutocompleteArtist component', () => {
  describe('With artist hits', () => {
    beforeEach(() => {
      mockHits = mockArtistHits
      mockSendEvent = jest.fn()
    })

    it('should display "Artistes"', () => {
      render(<AutocompleteArtist onItemPress={jest.fn()} />)

      expect(screen.getByText('Artistes')).toBeOnTheScreen()
    })

    it('should call `onItemPress` on press', async () => {
      const onItemPress = jest.fn()
      render(<AutocompleteArtist onItemPress={onItemPress} />)

      await user.press(screen.getByTestId('autocompleteArtistItem_fffff77d'))

      expect(onItemPress).toHaveBeenCalledWith('fffff77d', 'Damiano David')
    })

    it('should send an Algolia click event on artist suggestion press', async () => {
      render(<AutocompleteArtist onItemPress={jest.fn()} />)

      await user.press(screen.getByTestId('autocompleteArtistItem_fffff77d'))

      expect(mockSendEvent).toHaveBeenCalledWith(
        'click',
        mockArtistHits[0],
        'Artist Suggestion Clicked'
      )
    })
  })

  describe('Without artist hits', () => {
    beforeEach(() => {
      mockHits = []
    })

    it('should not display "Artistes"', async () => {
      render(<AutocompleteArtist onItemPress={jest.fn()} />)

      expect(screen.queryByText('Artistes')).not.toBeOnTheScreen()
    })
  })
})
