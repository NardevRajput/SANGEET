import { useEffect, useState } from 'react'
export function useLS(k, d) {
  const key = 'sangeet:v1:' + k
  const [v, setV] = useState(() => { try { const s = localStorage.getItem(key); return s === null ? d : JSON.parse(s) } catch { return d } })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage unavailable */ } }, [key, v])
  return [v, setV]
}
export const fmt = (s) => { s = Number.isFinite(s) ? s : 0; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` }
