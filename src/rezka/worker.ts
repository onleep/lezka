type Connect = (
  address: { hostname: string; port: number },
  options: { secureTransport: 'on' },
) => {
  readable: ReadableStream<Uint8Array<ArrayBuffer>>;
  writable: WritableStream<Uint8Array>;
  opened: Promise<unknown>;
  closed: Promise<void>;
  close(): Promise<void>;
};

const crlf = globalThis.String.fromCharCode(13, 10);
const isCloudflare = globalThis.navigator?.userAgent === 'Cloudflare-Workers';
const maxBody = 4 * 1024 * 1024;
const maxHeader = 64 * 1024;
const allowedHeaders =
  'Content-Type, Accept, Accept-Language, X-Requested-With, X-Upstream-Cookie';
const corsHeaders = {
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': allowedHeaders,
  'Cache-Control': 'no-store',
  'Access-Control-Max-Age': '86400',
};

async function readBody(
  stream: ReadableStream<Uint8Array<ArrayBuffer>> | null,
  limit: number,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  if (!stream) return new Blob();
  const chunks: BlobPart[] = [];
  const overflow = new Error('Body is too large');
  let size = 0;
  const sink = new WritableStream<Uint8Array<ArrayBuffer>>({
    write(chunk) {
      size += chunk.byteLength;
      if (size > limit) throw overflow;
      chunks.push(chunk);
    },
  });
  await stream.pipeTo(sink, { signal }).catch((error: unknown) => {
    if (error !== overflow) throw error;
  });
  return size > limit ? null : new Blob(chunks);
}

async function fetchTLS(
  target: URL,
  method: string,
  headers: Headers,
  body: Blob,
  signal: AbortSignal,
  socketsModule = 'cloudflare:sockets',
) {
  // A runtime parameter keeps bundlers from resolving the Cloudflare-only module.
  const { connect } = (await import(socketsModule)) as { connect: Connect };
  signal.throwIfAborted();
  const socket = connect(
    { hostname: target.hostname, port: 443 },
    { secureTransport: 'on' },
  );
  void socket.closed.catch(() => {});
  const close = () => socket.close().catch(() => {});
  signal.addEventListener('abort', close, { once: true });
  try {
    await socket.opened;
    signal.throwIfAborted();
    headers.set('Host', target.hostname);
    headers.set('Connection', 'close');
    headers.set('Accept-Encoding', 'identity');
    if (method === 'POST') headers.set('Content-Length', String(body.size));
    // HTTP/1.0 avoids chunked framing; read until the server closes.
    let head = `${method} ${target.pathname}${target.search} HTTP/1.0${crlf}`;
    for (const [name, value] of headers) head += `${name}: ${value}${crlf}`;
    await new Blob([head, crlf, body]).stream().pipeTo(socket.writable, {
      signal,
      preventClose: true,
    });
    const data = await readBody(
      socket.readable,
      maxBody + maxHeader + 4,
      signal,
    );
    if (!data) throw new Error('Upstream response is too large');
    const raw = new Uint8Array(await data.arrayBuffer());
    // Preserve header bytes directly; TextDecoder('latin1') uses Windows-1252.
    const headerText = Array.from(raw.subarray(0, maxHeader + 4), (byte) =>
      String.fromCharCode(byte),
    ).join('');
    const end = headerText.indexOf(crlf + crlf);
    if (end < 0) throw new Error('Invalid HTTP headers');
    const [statusLine, ...lines] = headerText.slice(0, end).split(crlf);
    const status = Number(
      /^HTTP\/1\.[01] ([2-5][0-9]{2})(?: .*)?$/.exec(statusLine ?? '')?.[1],
    );
    const resHeaders = new Headers(
      lines.map((line) => line.split(/:(.*)/s, 2) as [string, string]),
    );
    if (resHeaders.has('Transfer-Encoding'))
      throw new Error('Unexpected Transfer-Encoding');
    const noBody = [204, 205, 304].includes(status);
    let payload: Blob | null = new Blob([raw.subarray(end + 4)]);
    const length = resHeaders.get('Content-Length');
    if (
      payload.size > maxBody ||
      (noBody && payload.size) ||
      (!noBody &&
        length !== null &&
        (!/^[0-9]+$/.test(length) || Number(length) !== payload.size))
    )
      throw new Error('Invalid HTTP body length');
    const encoding = resHeaders.get('Content-Encoding')?.toLowerCase();
    if (payload.size && encoding && encoding !== 'identity') {
      if (encoding !== 'gzip' && encoding !== 'deflate')
        throw new Error('Unsupported compression');
      payload = await readBody(
        payload.stream().pipeThrough(new DecompressionStream(encoding)),
        maxBody,
        signal,
      );
      if (!payload) throw new Error('Decoded response is too large');
    }
    resHeaders.delete('Content-Encoding');
    resHeaders.delete('Content-Length');
    return new Response(noBody ? null : payload, {
      status,
      headers: resHeaders,
    });
  } finally {
    signal.removeEventListener('abort', close);
    await close();
  }
}

async function handleRequest(request: Request) {
  const origin = request.headers.get('Origin') || '';
  function respond(status: number, body?: string) {
    return new Response(body, {
      status,
      headers: { ...corsHeaders, 'Access-Control-Allow-Origin': origin },
    });
  }
  if (
    !/^https?:\/\/yumata\.github\.io$/i.test(origin) &&
    !/^https?:\/\/([a-z0-9-]+\.)*lampa\.mx$/i.test(origin)
  )
    return new Response(null, { status: 403 });
  if (request.method === 'OPTIONS') return respond(204);
  if (!['GET', 'POST'].includes(request.method)) return respond(405);
  const url = new URL(request.url).searchParams.get('url') || '';
  const target = URL.canParse(url) ? new URL(url) : null;
  if (!target) return respond(400);
  if (
    target.port ||
    target.username ||
    target.password ||
    target.protocol !== 'https:' ||
    !target.hostname.includes('.') ||
    target.hostname === new URL(request.url).hostname ||
    /:|^\d+\.\d+\.\d+\.\d+$|\.localhost$/.test(target.hostname)
  )
    return respond(403);
  const headers = new Headers({
    'User-Agent': 'Mozilla/5.0',
    Accept: 'text/html',
  });
  for (const name of allowedHeaders.split(', ')) {
    const value = request.headers.get(name);
    value && headers.set(name === 'X-Upstream-Cookie' ? 'Cookie' : name, value);
  }
  const signal = AbortSignal.timeout(10000);
  try {
    const body = await readBody(request.body, 1024 * 1024, signal);
    if (!body) return respond(413);
    if (request.method === 'GET' && body.size) return respond(400);
    const response = isCloudflare
      ? await fetchTLS(target, request.method, headers, body, signal)
      : await fetch(target, {
          method: request.method,
          headers,
          body: body.size ? body : null,
          redirect: 'manual',
          signal,
        });
    const payload = await readBody(response.body, maxBody, signal);
    if (!payload) return respond(502);
    return respond(
      // 301-302 without following redirects
      [204, 205, 304].includes(response.status) ? 200 : response.status,
      await payload.text(),
    );
  } catch {
    return respond(signal.aborted ? 504 : 502);
  }
}

export const onRequest = (c: { request: Request }) => handleRequest(c.request);
export default { fetch: handleRequest };
export const config = { path: '/' };
