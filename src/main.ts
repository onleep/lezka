import { addButtons, addSeriesButtons } from './buttons';
import { playDub, setupPlayback } from './play';
import { getCardRecs, getDubs, getRezkaCard } from './rezka/main';
import { getAuth, loader, playRecord } from './utils';

async function openSeries({ media, dubs, dub, season = -1 }: OpenSeriesParams) {
  if (!dub?.source.series) return Lampa.Noty.show('Озвучки не найдены');
  const series = await loader(dub.source.series);
  if (!series) return Lampa.Noty.show('Серии не найдены');
  const seriesState: RezkaSeriesState = {
    ...{ dub, dubs, series },
    async selectDub(dub) {
      const series = await loader(dub.source.series!);
      if (!series) return Lampa.Noty.show('Серии не найдены');
      Object.assign(this, { dub, series });
      const season = Number(Lampa.Activity.active()?.season);
      Lampa.Activity.replace({
        season: series[season] ? season : Object.keys(series)[0]!,
      });
    },
    async play(episode) {
      await playDub({ media, dub: this.dub, episode, series: this.series });
    },
  };
  Lampa.Activity.push({
    component: 'episodes',
    title: 'Серии',
    url: '',
    page: 1,
    card: media,
    lezkaSeries: seriesState,
    season: series[season] ? season : Object.keys(series)[0],
  });
}

async function openLast({ media, dubs, isMovie, prevPage }: OpenLastParams) {
  const history = playRecord(media);
  const dub = dubs.find(({ source }) => source.dubId == history?.dubId);
  if (isMovie) return playDub({ media, dub: dub || dubs[0], dubs });
  else if (!dub || history?.episode == null || history?.season == null)
    return openSeries({ media, dubs, dub: dubs[0], season: history?.season });
  const { episode, season } = history;
  const series = await loader(dub.source.series!);
  if (!series?.[season]?.includes(episode))
    return openSeries({ media, dubs, dub, season });
  const playback = { media, dub, episode: { season, episode }, series };
  return Lampa.Select.show({
    title: 'HDrezka',
    items: [{ title: 'Продолжить', resume: true }, { title: 'Список серий' }],
    async onSelect({ resume }) {
      if (resume && (await playDub(playback))) return;
      return openSeries({ media, dubs, dub, season });
    },
    onBack: () => Lampa.Controller.toggle(prevPage),
  });
}

function setupSeries({ type, object }: LampaTypes.AppEventMap['activity']) {
  const state = object.lezkaSeries;
  if (type !== 'init' || !object.activity || !state) return;
  const screen = object.activity.component as LampaTypes.MakerCategoryInstance;
  addSeriesButtons({ object, screen, state });
  screen.use({
    onInstance(_item, data) {
      const { season_number: season, episode_number: episode, params } = data;
      if (season == null || episode == null || !params) return;
      if (!state.series[season]?.includes(episode)) {
        data.left_text = 'Недоступно в этой озвучке';
        data.left_days = 1;
        return;
      }
      params.onEnter = () => state.play({ season, episode });
    },
  });
}

function setupMediaCard(event: LampaTypes.FullEvent) {
  if (event.type != 'complite') return;
  const button = Lampa.Template.get('lezka_button');
  event.body.find('.full-start-new__buttons').prepend(button);
  button.on('hover:enter', async () => {
    if (!getAuth()) return;
    const media = event.data.movie;
    const prevPage = Lampa.Controller.enabled().name;
    const card = await loader(() => getRezkaCard(media));
    if (!card) return Lampa.Noty.show('Ресурс не найден');
    let doc: Document | undefined = card.doc;
    const animeRecs = card.category == 'animation' && getCardRecs(doc);
    if (!card.isMovie && animeRecs) {
      const url: string = await new Promise((resolve) =>
        Lampa.Select.show({
          title: 'Выбрать сезон',
          items: animeRecs.recs,
          onSelect: ({ url }) => resolve(url),
          onBack: () => resolve(''),
        }),
      );
      if (!url) return Lampa.Controller.toggle(prevPage);
      if (url != card.url) doc = await loader(() => animeRecs.getCard(url));
    }
    const dubs = doc && getDubs(doc);
    if (!dubs) return Lampa.Noty.show('Ресурс не найден');
    return openLast({ media, dubs, isMovie: card.isMovie, prevPage });
  });
}

function init() {
  addButtons();
  setupPlayback();
  Lampa.Listener.follow('full', setupMediaCard);
  Lampa.Listener.follow('activity', setupSeries);
}

function bootstrap() {
  if (window.lezka_started) return;
  window.lezka_started = true;
  if (!window.appready) {
    Lampa.Listener.follow('app', function ready(event) {
      if (event.type != 'ready') return;
      Lampa.Listener.remove('app', ready);
      init();
    });
  } else init();
}

bootstrap();
