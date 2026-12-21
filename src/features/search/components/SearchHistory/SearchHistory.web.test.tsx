import React, { useState } from 'react'
import { TextInput } from 'react-native'

import { SearchHistory } from 'features/search/components/SearchHistory/SearchHistory'
import { mockedSearchHistory } from 'features/search/fixtures/mockedSearchHistory'
import { HistoryItem } from 'features/search/types'
import { render, screen, userEvent } from 'tests/utils/web'

const mockOnHistoryEmptied = jest.fn()

function History({ initialHistory }: { initialHistory: HistoryItem[] }) {
  const [history, setHistory] = useState(initialHistory)
  const removeItem = (item: HistoryItem) =>
    setHistory((previous) => previous.filter(({ createdAt }) => createdAt !== item.createdAt))

  return (
    <SearchHistory
      history={history}
      queryHistory=""
      removeItem={removeItem}
      onPress={jest.fn()}
      onHistoryEmptied={mockOnHistoryEmptied}
    />
  )
}

const getRemoveButton = (label: string) =>
  screen.getByRole('button', { name: `Supprimer ${label} de l’historique` })

describe('SearchHistory on the web', () => {
  it('should focus the next remove button after removing an item', async () => {
    render(<History initialHistory={mockedSearchHistory.slice(0, 2)} />)

    await userEvent.click(getRemoveButton('manga'))

    expect(getRemoveButton('vinyle')).toHaveFocus()
  })

  it('should focus the previous remove button after removing the last item', async () => {
    render(<History initialHistory={mockedSearchHistory.slice(0, 2)} />)

    await userEvent.click(getRemoveButton('vinyle'))

    expect(getRemoveButton('manga')).toHaveFocus()
  })

  it('should notify once the history is emptied, to move the focus out of it', async () => {
    render(<History initialHistory={mockedSearchHistory.slice(0, 1)} />)

    await userEvent.click(getRemoveButton('manga'))

    expect(mockOnHistoryEmptied).toHaveBeenCalledTimes(1)
  })

  it('should not move the focus when a query filters out an item whose removal failed', async () => {
    render(<HistoryWithFailingRemoval />)

    await userEvent.click(getRemoveButton('manga'))
    await userEvent.type(screen.getByTestId('query'), 'v')

    expect(screen.getByTestId('query')).toHaveFocus()
  })
})

function HistoryWithFailingRemoval() {
  const [query, setQuery] = useState('')
  const history = mockedSearchHistory.slice(0, 2).filter(({ label }) => label.startsWith(query))

  return (
    <React.Fragment>
      <TextInput testID="query" value={query} onChangeText={setQuery} />
      <SearchHistory
        history={history}
        queryHistory={query}
        removeItem={() => undefined}
        onPress={jest.fn()}
      />
    </React.Fragment>
  )
}
