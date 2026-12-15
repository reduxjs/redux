// Ported from redux-thunk v3.1.0 (MIT), copyright 2015-present Dan Abramov.
// https://github.com/reduxjs/redux-thunk/tree/v3.1.0

import {
  applyMiddleware,
  createStore,
  thunk as thunkMiddleware,
  withExtraArgument
} from 'redux'

describe('thunk middleware', () => {
  const doDispatch = () => {}
  const doGetState = () => 42
  const nextHandler = thunkMiddleware({
    dispatch: doDispatch,
    getState: doGetState
  })

  it('must return a function to handle next', () => {
    expect(nextHandler).toBeInstanceOf(Function)
    expect(nextHandler.length).toBe(1)
  })

  describe('handle next', () => {
    it('must return a function to handle action', () => {
      // @ts-ignore
      const actionHandler = nextHandler()

      expect(actionHandler).toBeInstanceOf(Function)
      expect(actionHandler.length).toBe(1)
    })

    describe('handle action', () => {
      it('must run the given action function with dispatch and getState', () => {
        // @ts-ignore
        const actionHandler = nextHandler()

        actionHandler((dispatch: any, getState: any) => {
          expect(dispatch).toBe(doDispatch)
          expect(getState).toBe(doGetState)
        })
      })

      it('must pass action to next if not a function', () => {
        const actionObj = {}

        // @ts-ignore
        const actionHandler = nextHandler(action => {
          expect(action).toBe(actionObj)
        })

        actionHandler(actionObj)
      })

      it('must return the return value of next if not a function', () => {
        const expected = 'redux'
        // @ts-ignore
        const actionHandler = nextHandler(() => expected)

        // @ts-ignore
        const outcome = actionHandler()
        expect(outcome).toBe(expected)
      })

      it('must return value as expected if a function', () => {
        const expected = 'rocks'
        // @ts-ignore
        const actionHandler = nextHandler()

        const outcome = actionHandler(() => expected)
        expect(outcome).toBe(expected)
      })

      it('must be invoked synchronously if a function', () => {
        // @ts-ignore
        const actionHandler = nextHandler()
        let mutated = 0

        // eslint-disable-next-line no-plusplus
        actionHandler(() => mutated++)
        expect(mutated).toBe(1)
      })
    })
  })

  describe('handle errors', () => {
    it('must throw if argument is non-object', () => {
      expect(() => {
        // @ts-expect-error
        thunkMiddleware()
      }).toThrow(TypeError)
    })
  })

  describe('withExtraArgument', () => {
    it('must pass the third argument', () => {
      const extraArg = { lol: true }
      // @ts-ignore
      withExtraArgument(extraArg)({
        dispatch: doDispatch,
        getState: doGetState
      })()((dispatch: any, getState: any, arg: any) => {
        expect(dispatch).toBe(doDispatch)
        expect(getState).toBe(doGetState)
        expect(arg).toBe(extraArg)
      })
    })
  })
})

describe('core thunk store integration', () => {
  const reducer = (state = 0, action: { type: string }) =>
    action.type === 'increment' ? state + 1 : state

  it('runs nested dispatch synchronously and returns the thunk result', () => {
    const store = createStore(reducer, applyMiddleware(thunkMiddleware))
    const result = store.dispatch((dispatch, getState) => {
      dispatch({ type: 'increment' })
      return getState()
    })

    expect(result).toBe(1)
    expect(store.getState()).toBe(1)
  })

  it('preserves promise identity and propagates thrown errors', async () => {
    const store = createStore(reducer, applyMiddleware(thunkMiddleware))
    const result = Promise.resolve(42)
    expect(store.dispatch(() => result)).toBe(result)
    await expect(result).resolves.toBe(42)

    const error = new Error('thunk failed')
    expect(() =>
      store.dispatch(() => {
        throw error
      })
    ).toThrow(error)
  })

  it('keeps injected arguments isolated from the default middleware', () => {
    const services = { api: 'test-api' }
    const customStore = createStore(
      reducer,
      applyMiddleware(withExtraArgument(services))
    )
    const defaultStore = createStore(reducer, applyMiddleware(thunkMiddleware))

    expect(customStore.dispatch((_dispatch, _getState, extra) => extra)).toBe(
      services
    )
    expect(
      defaultStore.dispatch((_dispatch, _getState, extra) => extra)
    ).toBeUndefined()
  })
})
