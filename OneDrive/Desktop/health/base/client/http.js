export const useMocks = () => import.meta.env.VITE_USE_MOCKS !== 'false'
async function request(method, path, body) {
  const token = localStorage.getItem('token')
  const response = await fetch('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify(body),
  })
  const payload = await response.json()
  if (!response.ok || !payload.ok) {
    if (response.status === 401 && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event('session-expired'))
    throw Object.assign(new Error(payload.error?.message || 'API unavailable'), {
      code: payload.error?.code,
    })
  }
  return payload.data
}
export const http = Object.fromEntries(
  ['get', 'post', 'patch', 'delete'].map((method) => [
    method,
    (path, data) => request(method.toUpperCase(), path, data),
  ]),
)
