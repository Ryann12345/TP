import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'image-proxy',
      configureServer(server) {
        server.middlewares.use('/api/fetch-image', async (req, res) => {
          const urlObj = new URL(req.url, `http://${req.headers.host}`)
          let imageUrl = urlObj.searchParams.get('url')
          const b64Url = urlObj.searchParams.get('b64')
          
          if (b64Url) {
            try {
              imageUrl = decodeURIComponent(escape(atob(b64Url)))
            } catch (e) {
              console.error(`[Image Proxy] Base64 decode error:`, e.message)
            }
          }
          
          if (!imageUrl) {
            res.statusCode = 400
            res.end('Missing url parameter')
            return
          }

          console.log(`[Image Proxy] Fetching: ${imageUrl.substring(0, 80)}...`)

          try {
            const targetUrl = new URL(imageUrl)
            
            const options = {
              hostname: targetUrl.hostname,
              port: targetUrl.port || (targetUrl.protocol === 'https:' ? 443 : 80),
              path: targetUrl.pathname + targetUrl.search,
              method: 'GET',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
              }
            }

            const protocol = targetUrl.protocol === 'https:' ? 
              await import('https') : await import('http')

            const proxyReq = protocol.default.request(options, (proxyRes) => {
              console.log(`[Image Proxy] Response: ${proxyRes.statusCode}, Content-Type: ${proxyRes.headers['content-type']}`)
              
              res.setHeader('Access-Control-Allow-Origin', '*')
              res.setHeader('Access-Control-Allow-Methods', 'GET')
              
              if (proxyRes.statusCode === 301 || proxyRes.statusCode === 302 || proxyRes.statusCode === 307 || proxyRes.statusCode === 308) {
                const redirectUrl = proxyRes.headers.location
                console.log(`[Image Proxy] Redirect to: ${redirectUrl}`)
                res.setHeader('Location', `/api/fetch-image?url=${encodeURIComponent(redirectUrl)}`)
                res.statusCode = proxyRes.statusCode
                res.end()
                return
              }

              if (proxyRes.statusCode >= 400) {
                console.log(`[Image Proxy] Error response: ${proxyRes.statusCode}`)
                res.statusCode = proxyRes.statusCode
                res.end(`Error: ${proxyRes.statusCode}`)
                return
              }

              if (proxyRes.headers['content-type']) {
                res.setHeader('Content-Type', proxyRes.headers['content-type'])
              } else {
                res.setHeader('Content-Type', 'image/jpeg')
              }
              
              if (proxyRes.headers['content-length']) {
                res.setHeader('Content-Length', proxyRes.headers['content-length'])
              }

              proxyRes.pipe(res)
            })

            proxyReq.on('error', (error) => {
              console.error(`[Image Proxy] Request error:`, error.message)
              res.statusCode = 500
              res.end(`Proxy Error: ${error.message}`)
            })

            proxyReq.setTimeout(60000, () => {
              console.error(`[Image Proxy] Request timeout`)
              proxyReq.destroy()
              res.statusCode = 504
              res.end('Request Timeout')
            })

            proxyReq.end()

          } catch (error) {
            console.error(`[Image Proxy] Error:`, error.message)
            res.statusCode = 500
            res.end(`Error: ${error.message}`)
          }
        })
      }
    }
  ],
  server: {
    port: 3000,
    open: true
  }
})
