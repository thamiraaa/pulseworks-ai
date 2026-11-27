import { useEffect, useState } from 'react'
import { api, ApiError } from './client'

type State<T> = { data: T | null; loading: boolean; error: string | null }

export function useFetch<T>(path: string) {
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    setState({ data: null, loading: true, error: null })
    api.get<T>(path)
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }) })
      .catch((err) => {
        if (!cancelled) setState({ data: null, loading: false, error: err instanceof ApiError ? err.message : 'Unexpected error' })
      })
    return () => { cancelled = true }
  }, [path])

  return state
}
