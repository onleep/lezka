import { getAuth } from 'src/utils';

const proxiesRaw = [
  'nf.lezka.tv',
  'tc.lezka.tv',
  'cf.lezka.tv',
  'eqnkeqbfceyiqpnznbqb.supabase.co/functions/v1/lezka',
];
if (Lampa.Platform.is('android')) proxiesRaw.unshift('');
const proxies = Object.fromEntries(proxiesRaw.map((proxy) => [proxy, 0]));
const network = new Lampa.Reguest();

const cacheStorage: CacheStorageFn = (cacheKey, cacheTime?, response?) => {
  const cache: LezkaCache = Lampa.Storage.cache('lezka_cache', 20, {});
  if (cacheTime && response) {
    cache[cacheKey] = { response, expiresAt: Date.now() + cacheTime * 60000 };
    Lampa.Storage.set('lezka_cache', cache);
  } else if ((cache[cacheKey]?.expiresAt || 0) > Date.now())
    return cache[cacheKey]!.response;
};

async function proxyRequest(
  query: string,
  validate: RegExp,
  postData: string | undefined,
  headers: Record<string, string>,
) {
  const byTime = (a: string, b: string) => proxies[a]! - proxies[b]!;
  const queue = Object.keys(proxies).sort(byTime);
  const worker = Lampa.Storage.value('lezka_worker');
  if (worker) queue[0] ? queue.unshift(worker) : queue.splice(1, 0, worker);
  for (const proxy of queue) {
    const start = Date.now();
    if (proxy) delete headers.Cookie; // browser fetch blocks Cookie
    const response = await new Promise<string | null>((resolve) => {
      network.native<string>(
        proxy ? `https://${proxy}/?url=${encodeURIComponent(query)}` : query,
        resolve,
        ({ responseText = '' }) => resolve(responseText),
        postData,
        { dataType: 'text', timeout: 10000, headers },
      );
    }).catch(() => null);
    if (response?.includes('LoginForm'))
      return Lampa.Bell.push({ text: 'Неверный ID rezka или пароль' });
    const isValidResp = response && validate.test(response);
    if (proxy && proxy != worker)
      proxies[proxy] = isValidResp ? Date.now() - start : Infinity;
    if (isValidResp) return response;
  }
}

const queryLoad = new Map<string, ReturnType<typeof proxyRequest>>();
export async function request(
  query: string,
  validate: RegExp = /\S/,
  body?: string | URLSearchParams,
  cacheTime = 600,
) {
  const Cookie = getAuth() || '';
  const origin = Lampa.Platform.is('android') && { Origin: location.origin };
  const headers = { 'X-Upstream-Cookie': Cookie, Cookie, ...origin };
  const cacheKey = JSON.stringify([query, headers, body?.toString()]);
  if (cacheTime && cacheStorage(cacheKey)) return cacheStorage(cacheKey);
  if (queryLoad.has(cacheKey)) return queryLoad.get(cacheKey);
  const promise = proxyRequest(query, validate, body?.toString(), headers)
    .then((response) => {
      if (response && cacheTime) cacheStorage(cacheKey, cacheTime, response);
      return response;
    })
    .finally(() => queryLoad.delete(cacheKey));
  return queryLoad.set(cacheKey, promise).get(cacheKey);
}
