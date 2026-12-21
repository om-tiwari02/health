import { useNavigate } from 'react-router-dom'
import { redFlag } from '../../../../base/shared/safety'
export function useSafety() {
  const go = useNavigate()
  const screen = (...values) => {
    if (!redFlag(...values)) return false
    screen.redirect()
    return true
  }
  screen.redirect = () => go('/intake/emergency', { replace: true })
  return screen
}
