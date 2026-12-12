import { addEpisodeButtons } from './buttons';
import { loader, nearby, playRecord } from './utils';

export async function playDub(playback: MoviePlayback | EpisodePlayback) {
  const { Player, PlayerPanel, Timeline } = Lampa;
  const { media, dub, episode: current, series } = playback;
  const data = Player.playdata();
  const result = await loader(() => dub.source.streams(current));
  if (data !== Player.playdata()) return;
  if (!result?.streams) return Lampa.Noty.show('Источники не найдены');
  const { streams, subtitles } = result;
  let preferred: string = Lampa.Storage.field('lezka_quality');
  if (data) preferred = data.quality_switched || preferred;
  const qualities = Object.entries(streams);
  const [quality, url] =
    qualities.find(([key]) => key == preferred) ?? qualities.at(-1)!;
  playRecord(media, { ...current, dubId: dub.source.dubId });
  if (!series && data && Player.opened()) {
    data.quality = streams;
    data.subtitles = subtitles;
    Lampa.Controller.toggle('player');
    PlayerPanel.quality(streams, url);
    PlayerPanel.listener.send('flow', { url });
    return Player.subtitles(subtitles || []);
  }
  const title = media.title || media.name || '';
  const options: LampaTypes.PlayerData = { url, title, subtitles };
  Lampa.Favorite.add('history', media, 100);
  if (series) {
    if (data && Player.opened()) Player.close();
    const { season, episode } = current;
    options.quality_switched = quality;
    options.continue_play = Boolean(data);
    options.voiceovers = [{ name: dub.title, selected: true }];
    options.title = `${title} | сезон ${season} серия ${episode}`;
    options.lezka = { ...playback, switch: nearby(series, current) };
    options.timeline = Timeline.watchedEpisode(media, season, episode, true);
  } else {
    const timeKey = `${media.imdb_id}_${media.id}`;
    options.timeline = Timeline.view(timeKey, Timeline.link(media));
    options.voiceovers = playback.dubs.map((nextDub) => ({
      name: nextDub.title,
      selected: nextDub.title == dub.title,
      set enabled(value: boolean) {
        if (value) playDub({ ...playback, dub: nextDub });
      },
    }));
  }
  Player.play(options);
  PlayerPanel.quality(streams, url);
  return true;
}

export function setupPlayback() {
  const { Player, PlayerPanel, PlayerVideo, Storage } = Lampa;
  PlayerPanel.listener.follow('quality', () => {
    const data = Player.playdata();
    if (data) data.subtitles?.length && Player.subtitles(data.subtitles);
  });
  const switching = new Set<EpisodePlayback>();
  function switchEpisode(direction: EpisodeDirection) {
    const playback = (Player.playdata() || undefined)?.lezka;
    const episode = playback?.switch[direction];
    if (!playback || !episode) return;
    if (switching.size === switching.add(playback).size) return;
    const play = playDub({ ...playback, episode });
    return play.finally(() => switching.delete(playback));
  }
  addEpisodeButtons(() => switchEpisode('prev'));
  PlayerPanel.listener.follow('next', () => switchEpisode('next'));
  PlayerVideo.listener.follow('ended', () => {
    if (Storage.field('playlist_next')) switchEpisode('next');
  });
}
