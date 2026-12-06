import { useEffect, useState } from 'react'

// Har interval pe current time deta hai, taaki timers live chalein
export default function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(id)
  }, [interval])

  return now
}