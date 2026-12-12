// Rezka API
type RezkaRequestParams = {
  id: string;
  translator_id: string;
  action: 'get_movie' | 'get_episodes';
};
declare type RezkaStreamsSource = Document | RezkaRequestParams;

declare type RezkaCdnResponse = {
  streams?: string;
  url?: string | false;
  subtitle?: string | false;
  subtitle_lns?: Record<string, string> | false;
  episodes?: string;
};

/** quality: URL */
type RezkaStreams = Record<string, string>;
type RezkaStreamData = {
  streams: RezkaStreams;
  subtitles: LampaTypes.PlayerTrack[] | undefined;
};

/** season_number: episodes */
type RezkaSeries = Record<number, number[]>;
type RezkaEpisode = { season: number; episode: number };
type RezkaDub = {
  dubId: string;
  premium: boolean;
  streams: (episode?: RezkaEpisode) => Promise<RezkaStreamData | undefined>;
  series?: () => Promise<RezkaSeries | undefined>;
};
type RezkaDubItem = { title: string; source: RezkaDub };
/** Non-empty list of dubs. */
type RezkaDubList = [RezkaDubItem, ...RezkaDubItem[]];

// Playback and history
type EpisodeDirection = 'prev' | 'next';
declare type EpisodePlayback = {
  media: LampaTypes.MediaCard;
  dub: RezkaDubItem;
  episode: RezkaEpisode;
  series: RezkaSeries;
};
declare type MoviePlayback = Pick<EpisodePlayback, 'media' | 'dub'> & {
  dubs: RezkaDubList;
  episode?: never;
  series?: never;
};
type LastPlayback = Partial<RezkaEpisode> & { dubId: string };
declare type PlayHistory = Record<string, LastPlayback>;
declare type OpenLastParams = {
  media: LampaTypes.MediaCard;
  dubs: RezkaDubList;
  isMovie: boolean;
  prevPage: string;
};

// Episode screen
declare type OpenSeriesParams = {
  media: LampaTypes.MediaCard;
  dubs: RezkaDubList;
  dub: RezkaDubItem;
  season?: number;
};
type RezkaSeriesState = {
  dubs: RezkaDubList;
  dub: RezkaDubItem;
  series: RezkaSeries;
  selectDub(dub: RezkaDubItem): Promise<void>;
  play(episode: RezkaEpisode): Promise<void>;
};
declare type SeriesBarParams = {
  object: LampaTypes.ActivityParams;
  screen: LampaTypes.MakerCategoryInstance;
  state: RezkaSeriesState;
};

// Network and cache
declare type LezkaCache = Record<
  string,
  { response: string; expiresAt: number }
>;
declare type CacheStorageFn = (
  cacheKey: string,
  cacheTime?: number,
  response?: string,
) => string | undefined;

// Lampa extensions
declare interface Window {
  lezka_started?: boolean;
}
declare namespace LampaTypes {
  interface ActivityParams {
    lezkaSeries?: RezkaSeriesState;
  }
  interface PlayerData {
    lezka?: EpisodePlayback & {
      switch: Record<EpisodeDirection, RezkaEpisode | undefined>;
    };
  }
}
