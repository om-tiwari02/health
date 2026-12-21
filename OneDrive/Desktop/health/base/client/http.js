export const useMocks = () => import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true'
async function request(method, path, body) {
  const token = import.meta.env.DEV && localStorage.getItem('token')
  const response = await fetch('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify(body),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.ok !== true) {
    if (payload?.error?.code === 'EMERGENCY') window.location.replace('/intake/emergency')
    if (response.status === 401 && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event('session-expired'))
    throw Object.assign(
      new Error(
        payload?.error?.message || 'CareNav could not load the response. Try again shortly.',
      ),
      {
        code: payload?.error?.code || 'INVALID_RESPONSE',
        status: response.status,
      },
    )
  }
  return payload.data
}
export const http = Object.fromEntries(
  ['get', 'post', 'patch', 'delete'].map((method) => [
    method,
    (path, data) => request(method.toUpperCase(), path, data),
  ]),
)
