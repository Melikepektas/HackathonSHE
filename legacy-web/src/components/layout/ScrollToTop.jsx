import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Resets scroll position when the route changes (but keeps #anchor jumps working). */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])
  return null
}
