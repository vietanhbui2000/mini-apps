// Lobby Card's one server-side piece, a Cloudflare Pages Function at /mini-apps/lobby-card/api.
// Browsers can't read Letterboxd's public feeds and posters from another site, so this passes
// them on. It stores nothing and reaches only these places:
//   api?user=<name>     the member's public RSS feed
//   api?short=<code>    where a boxd.it link leads, as { url }
//   api?poster=<path>   a poster from a.ltrbxd.com
// Pages looks for functions in the site's own repo, which re-exports this one.
const USER = /^\w{2,15}$/;
const SHORT = /^\w{1,12}$/;
const POSTER = /^\/resized\/(?!.*\.\.)[\w./-]+\.jpg(\?v=\w+)?$/;

export async function onRequestGet({ request }) {
  // For this app only, not a free proxy for other sites.
  const from = request.headers.get('Sec-Fetch-Site');
  if (from && from !== 'same-origin') return problem(403);
  const params = new URL(request.url).searchParams;
  const user = params.get('user');
  const poster = params.get('poster');
  const short = params.get('short');
  if (user && USER.test(user)) {
    return pass(`https://letterboxd.com/${user.toLowerCase()}/rss/`, /xml/, 120);
  }
  if (short && SHORT.test(short)) return follow(short);
  if (poster && POSTER.test(poster)) {
    return pass(`https://a.ltrbxd.com${poster}`, /^image\/jpeg/, 31536000);
  }
  return problem(400);
}

// Only reads where the link leads. Following it would meet Letterboxd's bot check.
async function follow(code) {
  let res;
  try {
    res = await fetch(`https://boxd.it/${code}`, {
      redirect: 'manual',
      headers: { 'User-Agent': 'LobbyCard/1.0' },
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    return problem(504);
  }
  const url = res.headers.get('Location') || '';
  if (!/^https:\/\/letterboxd\.com\/./.test(url)) return problem(404);
  return Response.json({ url }, { headers: { 'Cache-Control': 'public, max-age=86400' } });
}

async function pass(url, type, maxAge) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': 'LobbyCard/1.0' },
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    return problem(504);
  }
  if (res.status === 404) return problem(404);
  const contentType = res.headers.get('Content-Type') || '';
  // A bot check comes back as a web page: report it instead of passing it on.
  if (!res.ok || !type.test(contentType)) return problem(502);
  return new Response(res.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': `public, max-age=${maxAge}`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// JSON tells the app the relay answered, unlike a host that doesn't have it.
function problem(status) {
  return Response.json({ status }, { status, headers: { 'Cache-Control': 'no-store' } });
}
