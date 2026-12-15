import type { Action, Dispatch, Middleware, Store, UnknownAction } from 'redux'
import { createStore } from 'redux'
import type {
  Action as PreviousAction,
  Dispatch as PreviousDispatch,
  Middleware as PreviousMiddleware,
  Store as PreviousStore,
  UnknownAction as PreviousUnknownAction
} from 'redux-v5'
import { createStore as createPreviousStore } from 'redux-v5'

// Keep the working tree compatible with applications using published Redux 5.
describe('published Redux 5 type compatibility', () => {
  interface State {
    count: number
  }

  interface IncrementAction extends Action<'increment'> {
    amount: number
  }

  test('stores can cross package boundaries in either direction', () => {
    const reducer = (state: State = { count: 0 }) => state

    expectTypeOf(createStore(reducer)).toExtend<PreviousStore<State>>()
    expectTypeOf(createPreviousStore(reducer)).toExtend<Store<State>>()

    expectTypeOf<Store<State, IncrementAction>>().toExtend<
      PreviousStore<State, IncrementAction>
    >()
    expectTypeOf<PreviousStore<State, IncrementAction>>().toExtend<
      Store<State, IncrementAction>
    >()
  })

  test('dispatch preserves the action and its return type', () => {
    expectTypeOf<Dispatch>().toEqualTypeOf<PreviousDispatch>()
    expectTypeOf<Dispatch<IncrementAction>>().toEqualTypeOf<
      PreviousDispatch<IncrementAction>
    >()
  })

  test('action types retain their published shape', () => {
    expectTypeOf<Action>().toEqualTypeOf<PreviousAction>()
    expectTypeOf<Action<'increment'>>().toEqualTypeOf<
      PreviousAction<'increment'>
    >()
    expectTypeOf<UnknownAction>().toEqualTypeOf<PreviousUnknownAction>()
  })

  test('middleware remains compatible with custom state and dispatch', () => {
    expectTypeOf<Middleware>().toEqualTypeOf<PreviousMiddleware>()
    expectTypeOf<
      Middleware<{}, State, Dispatch<IncrementAction>>
    >().toEqualTypeOf<
      PreviousMiddleware<{}, State, PreviousDispatch<IncrementAction>>
    >()
  })
})
