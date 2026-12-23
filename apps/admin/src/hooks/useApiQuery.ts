import { useCallback, useEffect, useReducer, useRef } from 'react'

export interface QueryState<T> {
  data: T | undefined
  error: unknown
  isLoading: boolean
  refetch: () => void
}

interface InternalState<T> {
  data: T | undefined
  error: unknown
  isLoading: boolean
}

type Action<T> =
  | { type: 'start' }
  | { type: 'success'; data: T }
  | { type: 'failure'; error: unknown }

function reducer<T>(state: InternalState<T>, action: Action<T>): InternalState<T> {
  switch (action.type) {
    case 'start':
      return { ...state, isLoading: true, error: undefined }
    case 'success':
      return { data: action.data, error: undefined, isLoading: false }
    case 'failure':
      return { ...state, error: action.error, isLoading: false }
  }
}

export function useApiQuery<T>(key: readonly unknown[], fetcher: () => Promise<T>): QueryState<T> {
  const [state, dispatch] = useReducer(reducer<T>, { data: undefined, error: undefined, isLoading: true })
  const fetcherRef = useRef(fetcher)
  const requestId = useRef(0)
  const serializedKey = JSON.stringify(key)

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  const run = useCallback(() => {
    requestId.current += 1
    const current = requestId.current
    dispatch({ type: 'start' })
    fetcherRef.current().then(
      (data) => {
        if (current === requestId.current) dispatch({ type: 'success', data })
      },
      (error: unknown) => {
        if (current === requestId.current) dispatch({ type: 'failure', error })
      },
    )
  }, [])

  useEffect(() => {
    run()
    return () => {
      requestId.current += 1
    }
  }, [serializedKey, run])

  return { data: state.data, error: state.error, isLoading: state.isLoading, refetch: run }
}
