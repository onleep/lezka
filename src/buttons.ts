export function addEpisodeButtons(onPrevious: () => void) {
  const panel = Lampa.PlayerPanel.render();
  const playButton = panel.find('.player-panel__playpause');
  const prevButton = Lampa.Template.elem('div', {
    class: 'button selector hide',
    html:
      '<svg style="-webkit-transform:scaleX(-1);transform:scaleX(-1)">' +
      '<use xlink:href="#sprite-player-next"/></svg>' +
      '<div class="tooltip">Назад</div>',
  });
  prevButton.on('hover:enter', onPrevious);
  playButton.before(prevButton);
  Lampa.Player.listener.follow('start', ({ lezka }) => {
    prevButton.classList[lezka?.switch.prev ? 'remove' : 'add']('hide');
    const next = panel.find('.player-panel__next');
    if (lezka) playButton.after(next.toggleClass('hide', !lezka.switch.next));
    else panel.find('.player-panel__playlist-buttons').append(next);
  });
}

function setupEpisodeList({ object, screen, state }: SeriesBarParams) {
  const season = { card: object.card, season_number: Number(object.season) };
  const episodes = state.series[season.season_number] ?? [];
  const onBuild = ({ results = [] }: LampaTypes.MakerData) => {
    // remove season header
    Array.isArray(results[0]?.episodes) && results.shift();
    // add rezka episodes missing from lampa.
    const params = {
      module: Lampa.Maker.module('Episode').only('Line', 'Mark'),
      createInstance(data: LampaTypes.MakerData) {
        const item = Lampa.Maker.make('Episode', data);
        Object.assign(data, { left_days: 0, time: '' });
        return item;
      },
    };
    if (episodes.length && results[0]?.comeing) results.shift();
    for (const episode_number of episodes)
      if (!results.some((item) => item.episode_number === episode_number))
        results.push({ ...season, episode_number, params: { ...params } });
  };
  screen.use({ onBuild }, 0);
  if (episodes.length) screen.empty = () => screen.build({ results: [] });
}

export function addSeriesButtons({ object, screen, state }: SeriesBarParams) {
  const { Controller, Template, Filter } = Lampa;
  const filter = new Filter(object);
  filter.set('filter', state.dubs);
  filter.onBack = () => Controller.toggle('content');
  filter.onSelect = (_type, dub) => state.selectDub(dub as RezkaDubItem);
  const html = filter.render().addClass('scroll--over');
  html.find('.filter--search').remove();
  const row = html.find('.scroll__body > div');
  const dubButton = row.find('.filter--filter');
  dubButton.find('span').html(state.dub.title);
  for (const season of Object.keys(state.series)) {
    const selected = season == object.season;
    const button = Template.elem('div', {
      class: 'simple-button selector',
      text: `Сезон ${season}${selected ? ' ✓' : ''}`,
    });
    if (!selected)
      button.on('hover:enter', () => Lampa.Activity.replace({ season }));
    selected ? dubButton[0]?.after(button) : row.append(button);
  }
  screen.explorer?.appendHead(html);
  setupEpisodeList({ object, screen, state });
  const buttons = html.find('.selector:not(.hide)');
  buttons.css({ flexShrink: 0, whiteSpace: 'nowrap' });
  buttons.on('hover:focus', function (this: HTMLElement) {
    html[0]?.Scroll?.update(this, true);
  });
  const appendButtons = () => Controller.collectionAppend(buttons);
  screen.use({
    onToggle: appendButtons,
    onScroll: () => Controller.own(screen) && appendButtons(),
    onDestroy: () => filter.destroy(),
  });
}

export function addButtons() {
  // media card
  const icon =
    '<svg style="color: #66d;"><use xlink:href="#sprite-movie"/></svg>';
  Lampa.Template.add(
    'lezka_button',
    '<div class="full-start__button selector lezka-button">' +
      icon.concat('<span>HDrezka</span></div>'),
  ); // settings
  Lampa.SettingsApi.addComponent({
    name: 'HDrezka',
    component: 'lezka',
    before: 'account',
    icon,
  });
  Lampa.SettingsApi.addParam({
    component: 'lezka',
    field: { name: 'Качество по умолчанию' },
    param: {
      name: 'lezka_quality',
      type: 'select',
      values: Object.fromEntries(
        ['360p', '480p', '720p', '1080p', '1080p Ultra', '2K', '4K'] //
          .map((quality) => [quality, quality]),
      ),
      default: '1080p Ultra',
    },
  });
  let passHash = Lampa.Storage.value('lezka_user_pass');
  const settingsFields = [
    {
      name: 'lezka_mirror',
      title: 'Зеркало HDrezka',
      onChange(value: string) {
        const regex = /^((?:https:\/\/)?(?:[a-z\d-]+\.)+[a-z]+)(?:\/|$)/i;
        let url = value.match(regex)?.[1];
        if (url && !url.includes('://')) url = 'https://' + url;
        if (value && !url) Lampa.Noty.show('Некорректный адрес зеркала');
        Lampa.Storage.set('lezka_mirror', url || '');
      },
    },
    // auth
    {
      name: 'lezka_user_id',
      title: 'ID rezka',
      onRender(item: LampaTypes.JQueryCollection) {
        item.css('border-top', '1px solid #444');
      },
    },
    {
      name: 'lezka_user_pass',
      title: 'Пароль',
      onRender(item: LampaTypes.JQueryCollection) {
        item.find('.settings-param__value').hide();
        item.data('string', true);
      },
      onChange(value: string) {
        if (!value || value == passHash) return;
        passHash = require('tiny-hashes/md5').default(value);
        Lampa.Storage.set('lezka_user_pass', passHash);
      },
    },
    {
      name: 'lezka_worker',
      title: 'Личный worker',
      onRender(item: LampaTypes.JQueryCollection) {
        item.css('border-top', '1px solid #444');
      },
      onChange(value: string) {
        const regex = /^(?:https?:\/\/)?(([\w-]+\.)+[a-z]+(\/[^/?#\s]+)*)\/*$/i;
        const url = value.trim().match(regex)?.[1];
        if (value && !url) Lampa.Noty.show('Некорректный адрес воркера');
        Lampa.Storage.set('lezka_worker', url || '');
      },
    },
  ];
  for (const { name, title, ...handlers } of settingsFields) {
    Lampa.SettingsApi.addParam({
      component: 'lezka',
      field: { name: title },
      param: {
        name,
        type: 'input',
        values: '',
        default: '',
        placeholder: 'Не указано',
      },
      ...handlers,
    });
  }
  Lampa.SettingsApi.addParam({
    component: 'lezka',
    field: { name: 'Видеосервер' },
    param: {
      name: 'lezka_cdn',
      type: 'select',
      values: { '0': 'ukrtelcdn', '1': 'voidboost' },
      default: '0',
    },
  });
}
