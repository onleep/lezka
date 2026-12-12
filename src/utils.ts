export async function loader<T>(func: () => Promise<T>) {
  Lampa.Loading.start();
  return func().finally(() => Lampa.Loading.stop());
}

export function playRecord(media: LampaTypes.MediaCard, data?: LastPlayback) {
  const key = `${media.imdb_id}_${media.id}`;
  const history = Lampa.Storage.get<PlayHistory>('lezka_history', {});
  if (!data) return history[key];
  Lampa.Storage.set('lezka_history', { ...history, [key]: data });
  return data;
}

export function nearby(seasons: RezkaSeries, current: RezkaEpisode) {
  const list = Object.entries(seasons).flatMap(([season, episodes]) =>
    episodes.map((episode) => ({ season: +season, episode })),
  );
  const index = list.findIndex(
    (item) => item.season == current.season && item.episode == current.episode,
  );
  return { prev: list[index - 1], next: list[index + 1] };
}

// safari 6 support
export function parseHtml(html = ''): Document {
  const doc = document.implementation.createHTMLDocument('');
  doc.documentElement.innerHTML = html;
  return doc;
}

export function getAuth() {
  if (!Lampa.Storage.value('lezka_mirror'))
    return Lampa.Noty.show('Зеркало не указано');
  const userId = Lampa.Storage.value('lezka_user_id');
  const userPass = Lampa.Storage.value('lezka_user_pass');
  if (!userId || !userPass) return Lampa.Noty.show('Авторизация не пройдена');
  return `dle_user_id=${userId}; dle_password=${userPass};`;
}
