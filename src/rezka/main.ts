import { parseHtml } from 'src/utils';
import { request } from './network';

const REZKA_URL = () => Lampa.Storage.value('lezka_mirror');

function parseSubtitles(value: string, lns: RezkaCdnResponse['subtitle_lns']) {
  const regex = /\[([^\]]+)\](https?:\/\/[^\s,]+)/g;
  const subtitles: LampaTypes.PlayerTrack[] = [];
  for (const [, label = '', url = ''] of value.matchAll(regex))
    subtitles.push({ label, url, lang: (lns && lns[label]) || '' });
  return subtitles.length ? subtitles : undefined;
}

async function getStreams(source: RezkaStreamsSource, episode?: RezkaEpisode) {
  let data: RezkaCdnResponse;
  const url = `${REZKA_URL()}/ajax/get_cdn_series/`;
  if (source instanceof Document) {
    const regex = /initCDNMoviesEvents\([\s\S]*?\);/;
    const call = source.documentElement.outerHTML.match(regex)?.[0] || '{}';
    data = JSON.parse(call.slice(call.indexOf('{'), call.lastIndexOf('}') + 1));
  } else {
    const pairs = Object.entries({ ...source, ...episode });
    const body = new URLSearchParams(pairs.map(([k, v]) => [k, String(v)]));
    const response = await request(url, /.m3u8/, body);
    data = JSON.parse(response || '{}');
  }
  const streams: RezkaStreams = {};
  const links = data.streams || data.url || '';
  const index = Number(Lampa.Storage.field('lezka_cdn'));
  const matches = links.matchAll(/\[([^\]]+)\]([^\s,]+)(?: or ([^\s,]+))?/g);
  for (const [, quality, ...urls] of matches)
    if (urls[index]?.includes('.m3u8')) streams[quality!] = urls[index];
    else if (urls[0]?.includes('.m3u8')) streams[quality!] = urls[0];
  const subtitles = parseSubtitles(data.subtitle || '', data.subtitle_lns);
  return Object.keys(streams).length ? { streams, subtitles } : undefined;
}

async function getSeries(params: RezkaRequestParams) {
  const url = `${REZKA_URL()}/ajax/get_cdn_series/`;
  const body = new URLSearchParams(params);
  const response = await request(url, /episodes/, body, 10);
  const { episodes }: RezkaCdnResponse = JSON.parse(response || '{}');
  const series: RezkaSeries = {};
  const list = parseHtml(episodes).querySelectorAll('.b-simple_episode__item');
  for (const { dataset } of list as NodeListOf<HTMLElement>) {
    const season_id = Number(dataset.season_id);
    series[season_id] ??= [];
    series[season_id].push(Number(dataset.episode_id));
  }
  return Object.keys(series).length ? series : undefined;
}

export function getDubs(doc: Document, dubs: RezkaDubItem[] = []) {
  const isMovie = !doc.getElementById('simple-episodes-tabs');
  const action = isMovie ? 'get_movie' : 'get_episodes';
  const id = doc.querySelector<HTMLInputElement>('#post_id')?.value;
  const list = doc.querySelectorAll('#translators-list .b-translator__item');
  const makeDub = (params?: RezkaRequestParams, premium = false): RezkaDub => ({
    premium,
    dubId: params?.translator_id ?? '1',
    streams: (episode) => getStreams(params || doc, episode),
    series: params && !isMovie ? () => getSeries(params) : undefined,
  }); // single dub
  if (!list.length) {
    const html = doc.documentElement?.outerHTML || '';
    const translator_id = /SeriesEvents\(\d+, (\d+)/.exec(html)?.[1];
    const params: RezkaRequestParams | undefined =
      id && translator_id ? { id, translator_id, action } : undefined;
    if (!params && (!isMovie || !html.includes('initCDNMoviesEvents('))) return;
    return [{ title: 'Стандартная', source: makeDub(params) }] as RezkaDubList;
  } // multiple dubs
  const premIcon =
    '<svg style="color:#66d;width:1em;height:1em;' +
    'margin-right:.5em;vertical-align:-.2em">' +
    '<use xlink:href="#sprite-player-flow"/></svg>';
  for (const el of list as NodeListOf<HTMLElement>) {
    const { translator_id } = el.dataset;
    if (!el.title || !id || !translator_id) continue;
    const lang = el.querySelector('img')?.title || '';
    const name = el.title + (el.title.includes(lang) ? '' : lang);
    const premium = el.classList.contains('b-prem_translator');
    const source = makeDub({ id, translator_id, action }, premium);
    const data = { title: premium ? premIcon + name : name, source };
    dubs[0]?.source.premium && !premium ? dubs.unshift(data) : dubs.push(data);
  }
  return dubs.length ? (dubs as RezkaDubList) : undefined;
}

export function getCardRecs(doc: Document) {
  const url = doc.querySelector('[property="og:url"]')?.getAttribute('content');
  const parts = doc.querySelectorAll('.b-post__partcontent_item .title');
  const recs = [...parts].flatMap((item) => {
    const title = item.textContent;
    if (!title || !/\[ТВ(?:-\d+)?\]/i.test(title)) return [];
    const href = item.querySelector('a')?.getAttribute('href') || url;
    return href ? [{ title, url: href }] : [];
  });
  const getCard = async (url: string) => {
    const html = await request(url, /.m3u8|translators/, '', 60);
    if (html) return parseHtml(html);
  };
  return recs.length > 1 ? { recs, getCard } : undefined;
}

function getDocInfo(doc: Document) {
  const isMovie = !doc.getElementById('simple-episodes-tabs');
  const url = doc.querySelector('[property="og:url"]')?.getAttribute('content');
  const category = url ? url?.split('/')[3] : undefined;
  return { isMovie, url, category };
}

function getExtId(doc: Document) {
  const results: Partial<Record<'imdb' | 'kp', string>> = {};
  for (const site of ['imdb', 'kp'] as const) {
    try {
      const href = doc
        .querySelector(`.b-post__info_rates.${site} > a`)
        ?.getAttribute('href');
      const encoded = href?.match(/\/help\/([^/]+)/)?.[1];
      const url = encoded ? decodeURIComponent(atob(encoded)) : href;
      const pattern =
        site == 'kp' ? /\/(?:film|series)\/(\d+)/i : /\/title\/(tt\d+)/i;
      results[site] = url?.match(pattern)?.[1];
    } catch {}
  }
  return results;
}

export async function getRezkaCard(lampaCard: LampaTypes.MediaCard) {
  const imdbId = lampaCard.imdb_id;
  const kpId = lampaCard.external_ids?.kinopoisk_id;
  const year = //
    (lampaCard.first_air_date || lampaCard.release_date)?.split('-')[0];
  const ruName = lampaCard.name || lampaCard.title || '';
  const origName = lampaCard.original_name || lampaCard.original_title || '';
  const isValidName = (s: string) => !/^$|[^a-zа-яё\d\s\p{P}\p{S}]/iu.test(s);
  const names = new Set(isValidName(origName) ? [origName, ruName] : [ruName]);
  let firstDoc = null;
  const fetchedUrls = new Set();
  for (const name of names) {
    const query = encodeURIComponent(`${name} ${year || ''}`);
    const url = `${REZKA_URL()}/engine/ajax/search.php?q=${query}`;
    const search = (await request(url, /section_list/)) || '';
    const links = //
      parseHtml(search).querySelectorAll('.b-search__section_list > li > a');
    for (const link of links as NodeListOf<HTMLAnchorElement>) {
      const url = link.getAttribute('href')!;
      const rezkaYear = url?.match(/(\d{4})\D*$/)?.[1];
      if (Math.abs(Number(year) - Number(rezkaYear || 0)) > 2) continue;
      if (fetchedUrls.size === fetchedUrls.add(url).size) continue;
      const card = await request(url, /.m3u8|translators/, '', 60);
      if (!card) continue;
      const rezkaDoc = parseHtml(card);
      const { kp: rezkaKpId, imdb: rezkaImdbId } = getExtId(rezkaDoc);
      if (!rezkaKpId && !rezkaImdbId && !firstDoc) firstDoc = rezkaDoc;
      if (
        (!imdbId && !kpId) ||
        (kpId && kpId == rezkaKpId) ||
        (imdbId && imdbId == rezkaImdbId)
      )
        return { doc: rezkaDoc, ...getDocInfo(rezkaDoc) };
    }
  } // if no imdbId && kpId results
  if (!firstDoc) return;
  Lampa.Noty.show('Результат поиска может быть неточным');
  return { doc: firstDoc, ...getDocInfo(firstDoc) };
}
