// Cloudflare Pages Function: GET /api/views  -> { views }
//                            POST /api/views -> adds 1, returns { views }
// Needs a KV namespace bound to this Pages project with the variable name VIEWS.
export async function onRequest({ request, env }) {
  const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' };
  if (!env.VIEWS) {
    return new Response(JSON.stringify({ error: 'KV binding "VIEWS" is not set up yet' }), { status: 500, headers });
  }
  let n = parseInt((await env.VIEWS.get('count')) || '0', 10) || 0;
  if (request.method === 'POST') {
    n += 1;
    await env.VIEWS.put('count', String(n));
  }
  return new Response(JSON.stringify({ views: n }), { headers });
}
