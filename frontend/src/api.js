// Deploy karte waqt .env mein VITE_API_URL=https://your-backend.com do. Local mein khali rehne do.
const BASE = import.meta.env.VITE_API_URL || ''

export const SOCKET_URL = BASE || undefined
export const getToken = () => localStorage.getItem('dischargex-token')
export const setToken = (t) =>
  t ? localStorage.setItem('dischargex-token', t) : localStorage.removeItem('dischargex-token')

export async function api(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    const e = new Error('network')
    e.network = true
    throw e
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(data.error || 'Request failed')
    e.status = res.status
    throw e
  }
  return data
}