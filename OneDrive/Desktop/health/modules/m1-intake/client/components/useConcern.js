import { useRef, useState } from 'react'
import { useSafety } from './useSafety'

export function useConcern(limit) {
  const screen = useSafety()
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const latest = useRef('')
  function change(next) {
    if (screen(next)) return
    if (next.length > limit) return false
    latest.current = next
    setText(next)
    return true
  }
  return {
    text,
    change,
    listening,
    screen,
    voice: {
      onActiveChange: setListening,
      onText: (words) => change((latest.current + ' ' + words).trim()),
    },
  }
}
