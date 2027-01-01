/** @jest-environment jsdom */
import React from 'react'
import { render, unmountComponentAtNode } from 'react-dom'
import Todo from './Todo'

it('exposes an operable checkbox labelled with the task and its current state', () => {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const onClick = jest.fn()
  const showTask = completed =>
    render(<Todo text="Buy milk" completed={completed} onClick={onClick} />, root)

  try {
    showTask(false)
    const checkbox = root.querySelector('input[type="checkbox"]')
    expect(checkbox).not.toBeNull()
    expect(checkbox.labels[0].textContent.trim()).toBe('Buy milk')
    expect(checkbox.checked).toBe(false)
    checkbox.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    showTask(true)
    expect(checkbox.checked).toBe(true)
  } finally {
    unmountComponentAtNode(root)
    root.remove()
  }
})
