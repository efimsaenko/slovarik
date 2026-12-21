import app from './dist/server/index.js'

// Standalone deployments must never trust an identity supplied by a client.
export default {
  fetch(request, env, ctx) {
    const headers = new Headers(request.headers)
    headers.delete('oai-authenticated-user-id')
    return app.fetch(new Request(request, { headers }), env, ctx)
  }
}
