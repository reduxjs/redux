/** @jest-environment jsdom */

import { unmountComponentAtNode } from 'react-dom'
import { act } from 'react-dom/test-utils'
import products from './api/products.json'

it('loads the product catalog when the example starts', () => {
  const root = document.createElement('div')
  root.id = 'root'
  document.body.appendChild(root)
  jest.useFakeTimers()

  try {
    require('./index')
    act(() => {
      jest.runOnlyPendingTimers()
    })

    expect(root.textContent).toContain(products[0].title)
  } finally {
    unmountComponentAtNode(root)
    root.remove()
    jest.useRealTimers()
  }
})
