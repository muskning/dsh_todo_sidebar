/** Static server for tests/preview.html on http://127.0.0.1:4173/ (design review only). */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const file = new URL('./preview.html', import.meta.url)

createServer(async (_request, response) => {
  try {
    const body = await readFile(file)
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    response.end(body)
  } catch (error) {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end(String(error))
  }
}).listen(4173, '127.0.0.1', () => console.log('preview http://127.0.0.1:4173/'))