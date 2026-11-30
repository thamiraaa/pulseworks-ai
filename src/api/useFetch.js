import { useEffect, useState } from 'react'
import { api, ApiError } from './client'

export function useFetch(path) {
  const [state, setState] = useState({ data: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    setState({ data: null, loading: true, error: null })
    api.get(path)
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }) })
      .catch((err) => {
        if (!cancelled) setState({ data: null, loading: false, error: err instanceof ApiError ? err.message : 'Unexpected error' })
      })
    return () => { cancelled = true }
  }, [path])

  return state
}
