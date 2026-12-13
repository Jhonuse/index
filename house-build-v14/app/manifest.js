export default function manifest() {
  return {
    name: 'My House', short_name: 'My House', description: 'House build tracker',
    start_url: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#f4f4f2', theme_color: '#0b72ff',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  }
}
