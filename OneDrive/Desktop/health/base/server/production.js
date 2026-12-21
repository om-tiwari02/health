process.env.NODE_ENV = 'production'
if (process.env.VERCEL === '1') {
  const { createGateway } = await import('./vercel.js')
  createGateway().listen(Number(process.env.PORT || 3000), '0.0.0.0')
} else {
  await import('./index.js')
}
