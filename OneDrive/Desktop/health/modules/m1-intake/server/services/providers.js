export function providerStatus(env = process.env) {
  const configured = Boolean(env.GROQ_API_KEY?.trim())
  const production = env.NODE_ENV === 'production'
  const allowed = env.ALLOW_EXTERNAL_AI?.trim().toLowerCase()
  const photo = configured && (!production || allowed === 'true')
  // The Vercel deployment offers consented text only. An explicit operator opt-out wins.
  const textEnabled =
    !production ||
    allowed === 'true' ||
    (!allowed && env.VERCEL === '1' && env.VERCEL_ENV === 'production')
  return { groq: configured && textEnabled, photo }
}
