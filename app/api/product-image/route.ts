const ALLOWED_HOST = 'nile-object-storage.ams3.digitaloceanspaces.com';

export async function GET(request: Request) {
  const source = new URL(request.url).searchParams.get('src');
  if (!source) return new Response('Missing image URL.', { status: 400 });

  let imageUrl: URL;
  try {
    imageUrl = new URL(source);
  } catch {
    return new Response('Invalid image URL.', { status: 400 });
  }

  if (imageUrl.protocol !== 'https:' || imageUrl.hostname !== ALLOWED_HOST || !imageUrl.pathname.startsWith('/images/')) {
    return new Response('Image host is not allowed.', { status: 400 });
  }

  const upstream = await fetch(imageUrl, { next: { revalidate: 3600 } });
  if (!upstream.ok || !upstream.body) return new Response('Product image unavailable.', { status: 502 });
  const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
  if (!contentType.startsWith('image/')) return new Response('Invalid product image response.', { status: 502 });

  return new Response(upstream.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
