/**
 * Unofficial ambient types for Lampa 3.4.6 (yumata/lampa-source, main).
 * For browser-side Lampa extensions; no import is required at runtime.
 * Audited 2026-11-11 against docs/ru, docs/en and both current repositories.
 * lampa-source: 9dce3c08fa92ca3ffd43939b06d66062f88046e5
 * lampa (distribution): a0aa9140d350612b9ad80c5a771c681f04ac4602
 * Runtime implementation takes precedence over documentation examples.
 * Modern 3.x API only: legacy Card/Interaction* APIs intentionally omitted.
 * Maintained as a snapshot, not an official upstream declaration.
 */

declare namespace LampaTypes {
  // Shared types
  type Loose = Record<string, unknown>;
  type Callback<T = unknown> = (value: T) => void;
  type MediaType = 'movie' | 'tv' | 'anime' | 'serial' | (string & {});

  interface MediaCard extends Loose {
    id: number | string;
    source?: string;
    title?: string;
    name?: string;
    original_title?: string;
    original_name?: string;
    overview?: string;
    poster_path?: string | null;
    backdrop_path?: string | null;
    release_date?: string;
    first_air_date?: string;
    vote_average?: number;
    vote_count?: number;
    genre_ids?: number[];
    genres?: Array<{ id: number; name: string }>;
    media_type?: MediaType;
    original_language?: string;
    imdb_id?: string | null;
    runtime?: number;
    origin_country?: string[];
    number_of_seasons?: number;
    number_of_episodes?: number;
    adult?: boolean;
    params?: MakerParams;
    external_ids?: {
      imdb_id?: string | null;
      wikidata_id?: string | null;
      kinopoisk_id?: string | null;
      tvdb_id?: number | null;
      tvrage_id?: number | null;
      freebase_mid?: string | null;
      freebase_id?: string | null;
      facebook_id?: string | null;
      instagram_id?: string | null;
      twitter_id?: string | null;
    };
  }

  interface MediaList<T = MediaCard> extends Loose {
    page?: number;
    results: T[];
    total_pages?: number;
    total_results?: number;
    title?: string;
  }

  /** Uninspected or highly dynamic upstream modules: deliberately not fabricated. */
  type UnspecifiedModule = Record<string, unknown>;
  type UnspecifiedConstructor = new (...args: unknown[]) => UnspecifiedModule;

  // DOM and jQuery
  interface JQueryEvent {
    type: string;
    target: EventTarget | null;
    currentTarget: EventTarget | null;
    originalEvent?: Event;
    which?: number;
    preventDefault(): void;
    stopPropagation(): void;
    stopImmediatePropagation(): void;
  }

  /** Accepts an external jQuery object without requiring @types/jquery. */
  interface JQueryLike {
    readonly jquery: string;
    readonly length: number;
  }

  /** Minimal jQuery collection returned by Lampa templates and UI helpers. */
  interface JQueryCollection {
    readonly length: number;
    [index: number]: HTMLElement;
    find(selector: string): JQueryCollection;
    closest(selector: string | JQueryCollection): JQueryCollection;
    eq(index: number): JQueryCollection;
    first(): JQueryCollection;
    toArray(): HTMLElement[];
    each(
      callback: (
        this: HTMLElement,
        index: number,
        element: HTMLElement,
      ) => unknown,
    ): this;
    filter(
      selector:
        | string
        | ((this: HTMLElement, index: number, element: HTMLElement) => boolean),
    ): JQueryCollection;
    is(selector: string | Element | JQueryCollection): boolean;
    index(element?: string | Element | JQueryCollection): number;
    data(key: string): unknown;
    data(key: string, value: unknown): this;
    val(): string | number | string[] | undefined;
    val(value: string | number | string[]): this;
    last(): JQueryCollection;
    parent(): JQueryCollection;
    parents(selector?: string): JQueryCollection;
    children(selector?: string): JQueryCollection;
    append(...contents: (DomLike | string)[]): this;
    before(...contents: (DomLike | string)[]): this;
    after(...contents: (DomLike | string)[]): this;
    prepend(...contents: (DomLike | string)[]): this;
    remove(): this;
    empty(): this;
    addClass(className: string): this;
    removeClass(className: string): this;
    toggleClass(className: string, state?: boolean): this;
    hasClass(className: string): boolean;
    on<TArgs extends unknown[] = unknown[]>(
      events: string,
      handler: (event: JQueryEvent, ...args: TArgs) => void,
    ): this;
    off<TArgs extends unknown[] = unknown[]>(
      events?: string,
      handler?: (event: JQueryEvent, ...args: TArgs) => void,
    ): this;
    trigger(event: string, extraParameters?: unknown): this;
    text(): string;
    text(value: string | number): this;
    html(): string | undefined;
    html(value: string | number): this;
    attr(name: string): string | undefined;
    attr(name: string, value: string | number | boolean): this;
    css(property: string): string;
    css(property: string, value: string | number): this;
    css(properties: Record<string, string | number>): this;
    hide(): this;
    show(): this;
    scrollTop(): number;
    scrollTop(value: number): this;
    height(): number | undefined;
    height(value: number | string): this;
    width(): number | undefined;
    width(value: number | string): this;
    outerHeight(includeMargin?: boolean): number | undefined;
    offset(): { top: number; left: number } | undefined;
    get(index: number): HTMLElement | undefined;
  }
  type DomLike = HTMLElement | JQueryCollection | JQueryLike;
  type HtmlContent = DomLike | Element | string;
  // Events
  type EventNames<T extends string> = T extends `${infer Head},${infer Tail}`
    ? Head | EventNames<Tail>
    : T;
  type EventPayload<TEvents, K extends string> = K extends keyof TEvents
    ? TEvents[K]
    : unknown;

  interface Subscription<TEvents extends object = Record<string, unknown>> {
    add<K extends string>(
      type: K,
      handler: Callback<EventPayload<TEvents, K>>,
    ): this;
    follow<K extends string>(
      type: K,
      handler: Callback<EventPayload<TEvents, EventNames<K>>>,
    ): this;
    has<K extends string>(
      type: K,
      handler: Callback<EventPayload<TEvents, K>>,
    ): boolean;
    remove<K extends string>(
      type: K,
      handler: Callback<EventPayload<TEvents, K>>,
    ): this;
    send<K extends string>(
      type: K,
      ...args: K extends keyof TEvents
        ? Record<never, never> extends TEvents[K]
          ? [payload?: TEvents[K]]
          : [payload: TEvents[K]]
        : [payload?: unknown]
    ): this;
    destroy(): void;
  }

  type SubscribeFactory = <
    TEvents extends object = Record<string, unknown>,
  >() => Subscription<TEvents>;

  interface FullEventBase {
    link: unknown;
    props: unknown;
  }

  /** These events are sent only after the full component has received a movie. */
  interface FullLoadEvent extends FullEventBase {
    /** Upstream spelling is complite, not complete. */
    type: 'start' | 'complite';
    body: JQueryCollection;
    object: ActivityParams;
    data: FullResponse & { movie: MediaCard };
  }

  /** Sent for each built screen block; its data depends on the block name. */
  interface FullBuildEvent extends FullEventBase {
    type: 'build';
    body: JQueryCollection;
    name: string;
    item: unknown;
    data: unknown;
  }

  /** Add menu items to options before Lampa opens the selector. */
  interface FullOptionsEvent extends FullEventBase {
    type: 'options';
    options: SelectItem[];
  }

  /** Narrow by type before accessing the payload of a full-screen event. */
  type FullEvent = FullLoadEvent | FullBuildEvent | FullOptionsEvent;

  interface AppEventMap {
    app: { type: string; [key: string]: unknown };
    activity: {
      type: 'init' | 'create' | 'start' | 'destroy' | 'archive';
      component: string;
      object: ActivityEntry;
    };
    full: FullEvent;
    torrent: { type: string; [key: string]: unknown };
    torrent_file: {
      type: string;
      item?: DomLike;
      element?: Loose;
      items?: Loose[];
      [key: string]: unknown;
    };
    line: { type: string; [key: string]: unknown };
    request_before: { params: NetworkParams };
    request_error: {
      params: NetworkParams;
      error: NetworkError;
      exception?: string;
    };
    request_secuses: {
      params: NetworkParams;
      data: unknown;
      abort?: () => Callback<unknown>;
    };
    resize_start: Loose;
    resize_end: Loose;
    'state:changed': {
      target: string;
      reason: string;
      method?: string;
      type?: string;
      card?: MediaCard;
      [key: string]: unknown;
    };
  }

  // Storage and network
  interface CacheEntry<T = unknown> {
    key: string;
    value: T;
    time: number;
  }

  interface StorageApi {
    listener: Subscription<{
      change: { name: string; value: unknown };
      add: { name: string; value: unknown };
      clear: { full?: boolean };
    }>;
    init(): void;
    /** Reads a stored value; a missing key returns an empty string. T does not validate data. */
    get<T = unknown>(name: string): T | '';
    /** Decodes booleans, digit strings and JSON; T is a caller-supplied schema. */
    get<T = unknown>(name: string, fallback: unknown): T;
    set<T>(
      name: string,
      value: T,
      nolisten?: boolean,
      callerror?: Callback<unknown>,
    ): void;
    /** Reads the preferred video resolution. */
    field(name: 'video_quality_default'): number;
    /** Reads a setting using the default registered in Params or SettingsApi. */
    field<T = unknown>(name: string): T;
    cache<T = unknown>(name: string, max?: number, empty?: T): T;
    add(name: string, value: unknown, nolisten?: boolean): true | undefined;
    value(name: string, fallback?: string): string;
    sync(
      name: string,
      method:
        | 'array_string'
        | 'array_object_id'
        | 'object_string'
        | 'object_object',
    ): void;
    /** Not equivalent to localStorage.removeItem; consult upstream workers. */
    remove(name: string, value?: unknown): void;
    clear(full?: boolean): void;
    /** Clears a key through its registered synchronization worker. */
    clean(name: string): void;
    getsize(callback: (bytes: number) => void): void;
    task(next: () => void): void;
    keys(): string[];
    restore(name: string, value: unknown): Promise<boolean>;
    /** Deletes the storage key; use remove() for synchronized values. */
    erase(name: string): void;
  }

  interface NetworkError extends Loose {
    status?: number;
    statusText?: string;
    responseText?: string;
    responseJSON?: Loose;
    decode_error?: string;
    decode_code?: number | string;
  }

  type NetworkErrorCallback = (error: NetworkError, exception?: string) => void;
  interface NetworkParams extends Loose {
    url?: string;
    timeout?: number;
    type?: string;
    method?: string;
    dataType?: string;
    headers?: Record<string, string>;
    cache?: { life: number };
    attempts?: number;
    post_data?: unknown;
  }

  interface NetworkRequest {
    get<T = unknown>(
      url: string,
      success?: Callback<T> | false | null,
      error?: NetworkErrorCallback | false | null,
      postData?: unknown,
    ): void;
    quiet<T = unknown>(
      url: string,
      success?: Callback<T> | false | null,
      error?: NetworkErrorCallback | false | null,
      postData?: unknown,
      params?: NetworkParams,
    ): void;
    silent<T = unknown>(
      url: string,
      success?: Callback<T> | false | null,
      error?: NetworkErrorCallback | false | null,
      postData?: unknown,
      params?: NetworkParams,
    ): void;
    native<T = unknown>(
      url: string,
      success?: Callback<T> | false | null,
      error?: NetworkErrorCallback | false | null,
      postData?: unknown,
      params?: NetworkParams,
    ): void;
    last<T = unknown>(
      url: string,
      success?: Callback<T> | false | null,
      error?: NetworkErrorCallback | false | null,
      postData?: unknown,
    ): void;
    timeout(milliseconds: number): void;
    /** Disables the callbacks tracked by silent() and native(); it does not abort every XHR. */
    clear(): void;
    again(custom?: NetworkParams): void;
    /** Request options, not a jqXHR or a Promise. */
    latest(): NetworkParams | undefined;
    errorDecode(jqXHR: unknown, error?: string): string;
    errorCode(
      error: NetworkError | null | undefined,
    ): number | string | undefined;
    errorJSON(error: NetworkError | null | undefined): Loose;
  }

  interface NetworkConstructor {
    new (): NetworkRequest;
  }

  // Components, activities and navigation

  interface ActivityParams extends Loose {
    component: string;
    title?: string;
    url?: string;
    page?: number;
    source?: string;
    id?: string | number;
    method?: MediaType;
    card?: MediaCard;
    movie?: MediaCard;
    params?: MakerParams;
  }

  /** Activity screen contract. The host injects activity before calling create(). */
  interface ScreenComponent {
    /** Injected by Activity before create() is called. */
    activity?: ActivityContext;
    /** Activity ignores the result and then calls render(true). */
    create(body: HTMLElement): void;
    start(): void;
    pause?(): void;
    stop?(): void;
    resize?(): void;
    beforeRefresh?(): void;
    destroy(): void;
    render(js?: boolean): DomLike;
  }

  type ScreenConstructor = new (params: ActivityParams) => ScreenComponent;
  /** Ordinary constructor function; Component.create() invokes it with new. */
  type ScreenFactory = (this: ScreenComponent, params: ActivityParams) => void;

  interface ComponentApi {
    add(name: string, component: ScreenConstructor | ScreenFactory): void;
    get(name: string): ScreenConstructor | undefined;
    create(params: ActivityParams): ScreenComponent;
  }

  interface ActivityContext {
    component: ScreenComponent;
    object: ActivityParams;
    is_started: boolean;
    is_stopped: boolean;
    loader(status: boolean): void;
    create(): void;
    start(): void;
    pause(): void;
    toggle(): void;
    resize(): void;
    refresh(): void;
    stop(): void;
    destroy(): void;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
    render(js: boolean): DomLike;
  }

  interface ActivityEntry extends ActivityParams {
    activity: ActivityContext | null;
  }

  interface ActivityApi {
    listener: Subscription<{
      popstate: { count: number };
      backward: { count: number };
    }>;
    init(): void;
    /** Creates and activates a screen. Call after the app ready event. */
    push(params: ActivityParams): void;
    back(): void;
    backward(): void;
    /** Destroys and recreates the screen, retaining its stack position. */
    replace(params: ActivityParams, clear: true): void;
    replace(params?: Partial<ActivityParams>, clear?: false): void;
    /** Returns the current stack entry, including its slide; the stack can be empty. */
    active(): ActivityEntry | undefined;
    all(): ActivityEntry[];
    own(component: { activity?: ActivityContext }): boolean | null | undefined;
    render(): HTMLElement;
    call(callback: (() => void) | false): void;
    /** Opens the startup activity; does not return an activity. */
    last(): void;
    out(): void;
    extractObject(activity: ActivityParams): ActivityParams;
    renderLayers(js: true): HTMLElement[];
    renderLayers(js?: false): JQueryCollection[];
    renderLayers(js: boolean): DomLike[];
    inActivity(): boolean;
    pushState(params: ActivityParams, replace?: boolean, mix?: string): void;
    mixState(mix: string): void;
    refresh(all?: boolean): void;
  }

  interface Route {
    name: string;
    callback(data: Loose): Partial<ActivityParams>;
  }

  interface RouterApi {
    add(name: string, callback: (data: Loose) => Partial<ActivityParams>): void;
    get(name: string): Route | undefined;
    call(name: string, data: Loose): void;
  }

  interface ControllerHandlers {
    link?: unknown;
    invisible?: boolean;
    toggle?: (() => void) | string;
    gone?: (() => void) | string;
    up?: (() => void) | string;
    down?: (() => void) | string;
    left?: (() => void) | string;
    right?: (() => void) | string;
    enter?: (() => void) | string;
    back?: (() => void) | string;
    long?: (() => void) | string;
    finish?: (() => void) | string;
    [action: string]: unknown;
  }

  interface ControllerWindow {
    name: string;
    below: string;
    check?: (() => boolean) | undefined;
  }

  interface ControllerApi {
    listener: Subscription<{ toggle: { name: string } }>;
    add(name: string, handlers: ControllerHandlers): void;
    move(direction: string): void;
    enter(): void;
    long(): void;
    finish(): void;
    back(): void;
    toggle(name: string, force?: boolean): void;
    trigger(name: string, params?: unknown): void;
    enabled(): { name: string; controller: ControllerHandlers | undefined };
    focus(element: DomLike): void;
    collectionSet(
      elements: DomLike,
      append?: DomLike | false,
      visibleOnly?: boolean,
    ): void;
    collectionFocus(
      element: DomLike | false | null | undefined,
      parent: DomLike,
      visibleOnly?: boolean,
    ): void;
    collectionAppend(
      elements: DomLike | HTMLElement[] | NodeListOf<HTMLElement>,
    ): void;
    enable(name: string): void;
    toContent(): void;
    own(link: unknown): boolean | undefined;
    clear(): void;
    windowOpen(name: string, isPresent?: () => boolean): ControllerWindow;
    windowClose(win: ControllerWindow, silent?: boolean): void;
    windowTop(): ControllerWindow | false;
    observe(): void;
  }

  interface KeypadApi {
    listener: Subscription<
      Record<
        | 'keydown'
        | 'keyup'
        | 'left'
        | 'up'
        | 'right'
        | 'down'
        | 'enter'
        | 'back'
        | 'longdown'
        | 'toup'
        | 'todown',
        { code: number; enabled: boolean; event: KeyboardEvent }
      > & { toggle: { status: boolean } }
    >;
    init(): void;
    enable(): void;
    disable(): void;
  }

  interface LayerApi {
    init(): void;
    visible(root?: DomLike): void;
    update(root?: DomLike): void;
  }

  // UI and settings
  interface LangApi {
    add(translations: Record<string, Record<string, string>>): void;
    translate(key: string, locale?: string): string;
    selected(codes: string[]): boolean;
    codes(): Record<string, string>;
    addCodes(codes: Record<string, string>): void;
    AddTranslation(locale: string, entries: Record<string, string>): void;
  }

  interface TemplateApi {
    /** Returns a jQuery collection by default, or an HTML string when asString is true. */
    get(name: string, variables?: Loose, asString?: false): JQueryCollection;
    get(name: string, variables: Loose | undefined, asString: true): string;
    get(
      name: string,
      variables: Loose | undefined,
      asString: boolean,
    ): JQueryCollection | string;
    /** Returns a cloned DOM element with template variables substituted. */
    js(name: string, variables?: Loose): HTMLElement;
    add(name: string, markup: string): void;
    all(): Record<string, string>;
    string(name: string): string;
    prefix(root: DomLike, prefix: string): Record<string, HTMLElement>;
    elem(
      tag: string,
      options?: {
        /** Upstream calls Element.addClass(), which expects a string. */
        class?: string;
        attrs?: Record<string, string | number | boolean>;
        text?: string;
        html?: string;
        children?: Node | Node[];
      },
    ): HTMLElement;
  }

  interface ScrollOptions {
    horizontal?: boolean;
    mask?: boolean;
    over?: boolean;
    nopadding?: boolean;
    notransition?: boolean;
    step?: number;
    scroll_by_item?: boolean;
    end_ratio?: number;
  }

  interface ScrollInstance {
    onWheel?: (step: number) => void;
    onScroll?: (position: number) => void;
    onEnd?: () => void;
    onAnimateEnd?: () => void;
    append(content: DomLike | Node | Array<DomLike | Node>): void;
    prepend(content: DomLike | Node | Array<DomLike | Node>): void;
    minus(content?: DomLike): void;
    height(minus?: DomLike): void;
    body(js: true): HTMLElement;
    body(js?: false): JQueryCollection;
    body(js: boolean): DomLike;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
    render(js: boolean): DomLike;
    clear(): void;
    params(): ScrollOptions;
    position(): number;
    restorePosition(): void;
    nopadding(): void;
    reset(): void;
    animated(): boolean;
    update(element: DomLike, toCenter?: boolean): void;
    immediate(element: DomLike, toCenter?: boolean): void;
    wheel(pixels: number): void;
    shift(pixels: number): void;
    /** Upstream spelling. */
    vieport(): { position: number; body: number; content: number };
    isEnd(endRatio?: number): boolean;
    isFilled(): boolean;
    destroy(): void;
    addSwipeDown(handler: () => void): void;
  }

  interface ScrollConstructor {
    new (options?: ScrollOptions): ScrollInstance;
  }

  interface SelectItem extends Loose {
    title: string;
    subtitle?: string;
    separator?: boolean;
    hide?: boolean;
    checkbox?: boolean;
    checked?: boolean;
    thumbnail?: string;
    html?: DomLike;
    url?: string;
    template?: string;
    ghost?: boolean;
    selected?: boolean;
    noenter?: boolean;
    picked?: boolean;
    onSelect?: (item: SelectItem, element: DomLike) => void;
    onCheck?: (item: SelectItem, element: DomLike) => void;
    onDraw?: (element: DomLike, item: SelectItem) => void;
  }

  interface SelectOptions<T extends SelectItem = SelectItem> {
    title: string;
    items: T[];
    onSelect?: (item: T, element: DomLike) => void;
    onBack?: () => void;
    onFocus?: (item: T, element: HTMLElement) => void;
    onCheck?: (item: T, element: DomLike) => void;
    onLong?: (item: T, element: HTMLElement) => void;
    onBeforeClose?: () => boolean;
    onDraw?: (element: DomLike, item: T) => void;
    onFullDraw?: (scroll: ScrollInstance) => void;
    fullsize?: boolean;
    nomark?: boolean;
    nohide?: boolean;
    [key: string]: unknown;
  }

  interface SelectApi {
    listener: Subscription;
    show<T extends SelectItem>(options: SelectOptions<T>): void;
    opened(): boolean;
    hide(): void;
    close(): void;
    closeAll(): void;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
    render(js: boolean): DomLike;
  }

  interface LoadingApi {
    start(
      onCancel?: () => void,
      text?: string,
      options?: { media?: Loose; progress?: number },
    ): void;
    stop(): void;
    setText(text: string): void;
    setProgress(
      progress: number,
      detail?:
        | string
        | {
            speed?: string;
            active_peers?: number | string;
            total_peers?: number | string;
          },
    ): void;
  }

  interface InputOptions {
    value: string;
    title?: string;
    password?: boolean;
    nosave?: boolean;
    free?: boolean;
    nomic?: boolean;
    textarea?: boolean;
    align?: 'top' | 'center' | 'bottom';
    keyboard?: string;
    layout?: string | Record<string, string[]>;
  }

  interface InputApi {
    edit(
      options: InputOptions,
      onDone: Callback<string>,
    ): {
      listener: Subscription<{ change: { value: string } }>;
      value(value: string): void;
      toggle(): void;
    };
  }

  interface ModalButton {
    name: string;
    onSelect(): void;
  }

  interface ModalOptions {
    title: string;
    /** Must provide find(). A raw HTML string fails inside Modal.bind(). */
    html: DomLike;
    size?: 'small' | 'medium' | 'large' | 'full';
    overlay?: boolean;
    align?: 'top' | 'center';
    mask?: boolean;
    buttons?: ModalButton[];
    buttons_position?: 'inside' | 'outside';
    select?: DomLike;
    onBack?: () => void;
    onSelect?: (element: JQueryCollection) => void;
    zIndex?: number;
    scroll?: ScrollOptions;
    scroll_to_center?: boolean;
  }

  interface ModalApi {
    listener: Subscription;
    open(options: ModalOptions): void;
    close(): void;
    closeAll(): void;
    update(content: DomLike): void;
    title(title: string): void;
    toggle(element?: DomLike): void;
    render(): JQueryCollection | undefined;
    scroll(): ScrollInstance | undefined;
    opened(): boolean;
  }

  interface NotyApi {
    show(message: string, options?: { style?: string; time?: number }): void;
    render(): DomLike;
  }

  interface BellApi {
    init(): void;
    push(options: {
      text?: string;
      from?: string;
      icon?: string;
      type?: 'info' | 'error';
      time?: number;
    }): void;
  }

  interface SettingsSection {
    component: string;
    name: string;
    icon: string;
    before?: string;
    after?: string;
  }

  interface SettingsField {
    name: string;
    description?: string;
  }

  interface SettingsParamBase<T = string | number | boolean> {
    component: string;
    param: {
      name: string;
      placeholder?: string;
      default?: T;
    } & (
      | {
          type: 'input';
          values: string | string[] | Record<string, string>;
        }
      | {
          type: 'trigger' | 'select';
          values?: string | string[] | Record<string, string>;
        }
    );
    field: SettingsField;
    onRender?: (item: JQueryCollection) => void;
    /** Raw input/option key, including 'true'/'false' for trigger. */
    onChange?: (value: string) => void;
  }

  interface SettingsDisplayParam {
    component: string;
    param: {
      name?: string;
      type: 'title' | 'static' | 'button';
    };
    field: SettingsField;
    onRender?: (item: JQueryCollection) => void;
    onChange?: () => void;
  }

  type SettingsParam<T = string | number | boolean> =
    | SettingsParamBase<T>
    | SettingsDisplayParam;

  interface SettingParams {
    listener: Subscription;
    init(): void;
    select(
      name: string,
      values?: string | string[] | Record<string, string>,
      fallback?: unknown,
    ): void;
    trigger(name: string, fallback?: boolean): void;
    field<T = unknown>(name: string): T;
    bind(elements: JQueryCollection, root: JQueryCollection): void;
    update(
      element: JQueryCollection,
      elements: JQueryCollection,
      root: JQueryCollection,
    ): void;
    values: Record<string, unknown>;
    defaults: Record<string, unknown>;
  }

  interface SettingsApi {
    addComponent(section: SettingsSection): void;
    getComponent(name: string): SettingsSection | undefined;
    removeComponent(name: string): void;
    addParam<T = string | number | boolean>(param: SettingsParam<T>): void;
    getParam(name: string): SettingsParam[] | undefined;
    removeParams(name: string): void;
    allComponents(): Record<string, SettingsSection>;
    allParams(): Record<string, SettingsParam[]>;
  }

  interface SettingsModuleApi {
    listener: Subscription<{
      open: { name: string; body: JQueryCollection; params?: Loose };
      close: Loose;
    }>;
    create(name: string, params?: Loose): void;
    update(): void;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
    render(js: boolean): DomLike;
    main(): { render(): JQueryCollection } | undefined;
  }

  interface HeadApi {
    init(): void;
    title(value: string): void;
    addElement<T extends DomLike>(element: T, action?: () => void): T;
    addIcon(svg: string, action?: () => void): JQueryCollection;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
  }

  interface MenuApi {
    addButton(
      svg: string,
      title: string,
      action?: () => void,
    ): JQueryCollection;
    addElement<T extends DomLike>(element: T, action?: () => void): T;
    render(): DomLike;
    toggle(): void;
    opened(): boolean;
    open(): void;
    close(): void;
    init(): void;
    ready(): void;
  }

  // Maker and modules

  type ModuleConstructor<THost = EmitApi> = new (host: THost) => object;

  interface EmitApi {
    components: object[];
    use(
      module: MakerHooks<this> & ThisType<this>,
      position?: number | null,
    ): void;
    use(module: ModuleConstructor<this>, position?: number | null): void;
    unuse(module: object): void;
    has(module: object | ModuleConstructor<this>): boolean;
    /** An onlyEvent handler can return a value. */
    emit(event: string, ...args: unknown[]): unknown;
  }

  interface MaskHelperInstance {
    moduleNames: string[];
    nameToBit: Record<string, number>;
    bitToName: Record<number, string>;
    MASK: { all: number; none: number; base?: number } & Record<string, number>;
    only(...names: string[]): number;
    add(mask: number, ...names: string[]): number;
    remove(mask: number, ...names: string[]): number;
    toggle(mask: number, ...names: string[]): number;
    except(...names: string[]): number;
    has(mask: number, name: string): boolean;
    getNames(mask: number): string[];
    toObject(mask: number): Record<string, boolean>;
    describe(mask: number): string;
  }

  interface MaskHelperConstructor {
    new (names: string[]): MaskHelperInstance;
  }

  interface MakerModuleMask extends MaskHelperInstance {
    MASK: MaskHelperInstance['MASK'] & { base: number };
  }

  interface MakerParams<THost extends EmitApi = MakerInstance> extends Loose {
    module?: number;
    emit?: MakerInitialHooks<THost>;
    createInstance?: (data: MakerData) => MakerInstance;
    items?: Loose;
    style?: { name?: string; [key: string]: unknown };
  }

  export interface MakerData<THost extends EmitApi = MakerInstance>
    extends Loose {
    params?: MakerParams<THost>;
    id?: number | string;
    source?: string;
    name?: string;
    original_title?: string;
    original_name?: string;
    season_number?: number;
    episode_number?: number;
    poster_path?: string | null;
    backdrop_path?: string | null;
    title?: string;
    results?: MakerData[];
  }

  type MakerChild<T> = T extends MakerMainInstance
    ? MakerLineInstance
    : T extends MakerLineInstance | MakerCategoryInstance
      ? MakerCardInstance
      : MakerInstance;

  interface MakerHookHandlers<T extends EmitApi> {
    onInit?: (this: T) => void;
    onCreate?: (this: T) => void;
    onEnter?: (this: T) => void;
    onlyEnter?: (this: T) => unknown;
    onFocus?: (this: T) => void;
    onMore?: (this: T) => void;
    onBuild?: (
      this: T,
      data: T extends { build(data: infer Data): void } ? Data : unknown,
    ) => void;
    onInstance?: (this: T, item: MakerChild<T>, data: MakerData) => void;
  }

  interface MakerHooks<T extends EmitApi = MakerInstance>
    extends MakerHookHandlers<T> {
    [event: string]: unknown;
  }

  type MakerInitialHooks<T extends EmitApi> = Omit<
    MakerHookHandlers<T>,
    'onInit'
  > &
    ThisType<T> & {
      /** Maker calls this once with the new instance as its argument. */
      onInit?: (this: void, instance: T) => void;
      [event: string]: unknown;
    };

  interface MakerInstance extends EmitApi {
    params: MakerParams;
    /** Set by create(); Main/Category/Line create their DOM in the constructor. */
    html?: HTMLElement;
    create(): void;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
    render(js: boolean): DomLike;
    destroy(): void;
  }

  interface MakerCardInstance extends MakerInstance {
    data: MakerData;
    visible(): void;
    update(): void;
    disable(status?: boolean): void;
  }

  interface MakerMainInstance extends MakerInstance {
    object: MakerData;
    activity: ActivityContext;
    scroll: ScrollInstance;
    html: HTMLElement;
    start(): void;
    pause(): void;
    resize(): void;
    build(data: MediaList<MakerData>[]): void;
    empty(status?: unknown): void;
  }

  interface MakerCategoryInstance extends MakerInstance {
    object: MakerData;
    explorer?: InstanceType<API['Explorer']>;
    activity: ActivityContext;
    scroll: ScrollInstance;
    html: HTMLElement;
    body: HTMLElement;
    start(): void;
    pause(): void;
    resize(): void;
    build(data: MediaList<MakerData>): void;
    empty(status?: unknown): void;
  }

  interface MakerLineInstance extends MakerInstance {
    data: MakerData;
    scroll: ScrollInstance;
    html: HTMLElement;
    wheel(step: number): void;
    visible(): void;
    toggle(): void;
  }

  interface MakerElementInstance extends MakerInstance {
    data: MakerData;
    toggle(): void;
  }

  interface EmptyInstance extends EmitApi {
    params: Loose;
    html: JQueryCollection;
    start(): void;
    noicon(): void;
    width(width: string): void;
    addButtons(buttons: Array<{ title: string; onEnter?: () => void }>): void;
    addInfoButton(information?: Array<[string, unknown]>): void;
    append(content: HtmlContent): void;
    render(js: true): HTMLElement;
    render(js?: false): JQueryCollection;
    render(js: boolean): DomLike;
    destroy(): void;
  }

  interface MakerInstanceMap {
    Card: MakerCardInstance;
    Main: MakerMainInstance;
    Category: MakerCategoryInstance;
    Line: MakerLineInstance;
    Company: MakerElementInstance;
    Discuss: MakerElementInstance;
    Episode: MakerElementInstance;
    Person: MakerElementInstance;
    Register: MakerElementInstance;
    Season: MakerElementInstance;
    CardParser: MakerElementInstance;
    Empty: EmptyInstance;
  }

  /** Names supported by Maker, derived from the instance map. */
  type MakerName = keyof MakerInstanceMap;

  interface MakerConstructor<T extends EmitApi = MakerInstance> {
    new (data: MakerData<T>): T;
  }

  interface MakerApi {
    /** Instantiates the named class; does not call create(). */
    make<K extends MakerName>(
      name: K,
      data?: MakerData<MakerInstanceMap[K]>,
      createModule?: (module: MakerModuleMask) => number,
    ): MakerInstanceMap[K];
    /** Returns a constructor. Pass the data object when constructing the instance. */
    get<K extends MakerName>(
      name: K,
      data?: MakerData<MakerInstanceMap[K]>,
      createModule?: (module: MakerModuleMask) => number,
    ): MakerConstructor<MakerInstanceMap[K]>;
    module(name: Exclude<MakerName, 'CardParser'>): MakerModuleMask;
    module(name: MakerName): MaskHelperInstance;
    map(
      name: MakerName,
    ): Record<string, MakerHooks | ModuleConstructor<MakerInstance>>;
    list(): MakerName[];
  }

  // Player and timeline
  interface PlayerTrack extends Loose {
    id?: number | string;
    title?: string;
    name?: string;
    enabled?: boolean;
    mode?: string;
    lang?: string;
    language?: string;
    url?: string;
    label?: string;
  }

  type PlayerQuality = Record<number, string | ({ url: string } & Loose)>;

  interface PlayerLevel extends Loose {
    width?: number;
    height?: number;
    bitrate?: number;
    name?: string;
    url?: string | string[];
  }

  type PlayerLevels =
    | PlayerLevel[]
    | Record<string, PlayerLevel | string | number>;

  type PlayerTranslations =
    | PlayerTrack[]
    | { tracks?: PlayerTrack[]; subs?: PlayerTrack[] };

  interface PlayerData extends Loose {
    url: string;
    title?: string;
    movie?: MediaCard;
    card?: MediaCard;
    quality?: PlayerQuality;
    quality_switched?: string;
    translate?: PlayerTranslations;
    timeline?: TimelineView;
    subtitles?: PlayerTrack[];
    playlist?: PlayerData[];
    iptv?: boolean;
    torrent_hash?: string;
    id?: number | string;
    url_reserve?: string;
    need_check_live_stream?: boolean;
    voiceovers?: PlayerTrack[];
  }

  interface PlayerEventMap {
    create: { data: PlayerData; abort(): void };
    start: PlayerData;
    ready: PlayerData;
    close: { data: PlayerData };
    destroy: Loose;
    external: PlayerData;
  }

  interface PlayerApi {
    listener: Subscription<PlayerEventMap>;
    /** Starts playback; create event handlers can cancel it by calling abort(). */
    play(data: PlayerData): void;
    playlist(items: PlayerData[]): void;
    subtitles(items: PlayerTrack[]): void;
    runas(
      target:
        | 'android'
        | 'ios'
        | 'webos'
        | 'apple'
        | 'apple_tv'
        | 'macos'
        | 'desktop'
        | 'other'
        | string,
    ): void;
    callback(handler: (() => void) | false): void;
    render(): DomLike;
    opened(): boolean;
    iptv(data: PlayerData): void;
    programReady(data: Loose): void;
    close(): void;
    getUrlQuality(quality: PlayerQuality, setBetter?: boolean): string;
    loading(status?: boolean): void;
    timecodeRecording(status: boolean): void;
    playdata(): PlayerData | false;
    toggle(): void;
  }

  /** Native TV/YouTube backends expose an HTMLElement with media-like methods. */
  interface PlayerVideoAdapter extends HTMLElement {
    currentTime: number;
    readonly duration: number;
    readonly paused: boolean;
    readonly videoWidth: number;
    readonly videoHeight: number;
    src: string;
    play(): unknown;
    pause(): void;
  }

  interface PlayerTube {
    name?: string;
    verify(url: string): boolean;
    create(
      callback: Callback<HTMLVideoElement | PlayerVideoAdapter>,
    ): DomLike | undefined;
  }

  interface PlayerVideoEventMap {
    play: Loose;
    pause: Loose;
    canplay: Loose;
    rewind: Loose;
    timeupdate: { current: number; duration: number };
    ended: Loose;
    error: { error: string; fatal: boolean };
    loadeddata: { current: number; duration: number };
    tracks: { tracks: ArrayLike<PlayerTrack> };
    subs: { subs: ArrayLike<PlayerTrack> };
    levels: { levels: PlayerLevels; current: string | number };
    progress: { down: string };
    videosize: { width: number; height: number };
    translate: { where: string; translate: PlayerTrack[] };
    destroy: { savemeta?: boolean };
  }

  interface PlayerVideoApi {
    listener: Subscription<PlayerVideoEventMap>;
    /** A method. Narrow with instanceof HTMLVideoElement before using native-only APIs. */
    video(): HTMLVideoElement | PlayerVideoAdapter | undefined;
    url(src: string, changeQuality?: boolean): void;
    playpause(): void;
    rewind(forward: boolean, customStep?: number): void;
    play(): void;
    pause(): void;
    size(value: string): void;
    speed(value: number | string): void;
    subsview(status: boolean): void;
    to(seconds: number): void;
    saveParams(): void;
    clearParamas(): void;
    setParams(params: Loose): void;
    pip(): void;
    volume(value: number): void;
    registerTube(tube: PlayerTube): boolean;
    removeTube(tube: PlayerTube): void;
    verifyTube(url: string): PlayerTube | false;
    render(): DomLike;
    destroy(saveMetadata?: boolean, keepPictureInPicture?: boolean): void;
  }

  interface PlayerPanelApi {
    listener: Subscription;
    setTracks(tracks: ArrayLike<PlayerTrack>): void;
    setSubs(subtitles: ArrayLike<PlayerTrack>): void;
    setLevels(levels: PlayerLevels, current: string | number): void;
    setFlows(flows: object | false): void;
    setTranslate(translations: PlayerTranslations): void;
    updateTranslate(where: string, translations: PlayerTrack[]): void;
    quality(quality: PlayerQuality, url: string): void;
    update(name: string, value: unknown): void;
    render(): JQueryCollection;
    toggle(): void;
    show(): void;
    hide(): void;
    visible(status: boolean): void;
    visibleStatus(): boolean;
    hideRewind(): void;
    mousemove(): void;
  }

  interface PlayerPlaylistApi {
    listener: Subscription;
    set(items: PlayerData[]): void;
    get(): PlayerData[];
    url(value: string): void;
    position(): number;
    show(): void;
    active(): void;
    prev(): void;
    next(): void;
    canNext(): boolean;
    destroy(): void;
  }

  interface TimelineLink {
    card: string;
    season?: number;
    episode?: number;
  }

  interface TimelineView extends Loose {
    hash: string;
    percent: number;
    time: number;
    duration: number;
    profile: number | string;
    updated: number;
    card?: string;
    season?: number;
    episode?: number;
    handler(percent: number, time: number, duration: number): void;
  }

  interface TimelineApi {
    listener: Subscription;
    read(nolisten?: boolean): void;
    filename(): string;
    link(
      card: MediaCard | null | undefined,
      season?: number | string,
      episode?: number | string,
    ): TimelineLink | null;
    view(hash: string, meta?: TimelineLink | null): TimelineView;
    update(
      params: TimelineView | (Partial<TimelineView> & { hash: string }),
    ): void;
    render(params: TimelineView): JQueryCollection;
    details(params: TimelineView, prefix?: string): JQueryCollection;
    watched(card: MediaCard, returnTime?: false): number;
    watched(
      card: MediaCard,
      returnTime: true,
    ): TimelineView | Array<{ ep: number; view: TimelineView }>;
    watchedEpisode(
      card: MediaCard,
      season: number,
      episode: number,
      returnTime?: false,
    ): number;
    watchedEpisode(
      card: MediaCard,
      season: number,
      episode: number,
      returnTime: true,
    ): TimelineView;
    format(params: TimelineView): {
      percent: string;
      time: string;
      duration: string;
    };
  }

  // Content API and account
  interface ApiParams extends Loose {
    source?: string;
    url?: string;
    id?: string | number;
    method?: string;
    page?: number;
    query?: string;
    type?: string;
    card?: MediaCard;
  }

  interface FullResponse extends Loose {
    movie?: MediaCard;
    persons?: Loose;
    collection?: MediaList;
    recomend?: MediaList;
    episodes?: Loose;
  }

  type ApiErrorCallback = (error?: unknown) => void;
  type ApiNext = (
    success: Callback<MediaList[]>,
    error: ApiErrorCallback,
  ) => void;

  interface ApiSource extends Loose {
    main?: (
      params: ApiParams,
      success: Callback<MediaList[]>,
      error: ApiErrorCallback,
    ) => ApiNext | undefined;
    category?: (
      params: ApiParams,
      success: Callback<MediaList[]>,
      error: ApiErrorCallback,
    ) => ApiNext | undefined;
    full?: (
      params: ApiParams,
      success: Callback<FullResponse>,
      error: ApiErrorCallback,
    ) => void;
    search?: (
      params: ApiParams,
      success: Callback<unknown>,
      error: ApiErrorCallback,
    ) => void;
    list?: (
      params: ApiParams,
      success: Callback<MediaList>,
      error: ApiErrorCallback,
    ) => void;
    clear?: () => void;
  }

  /** Content discovery and metadata available through Lampa.Api. */
  interface ContentApi {
    sources: Record<string, ApiSource>;
    main(
      params: ApiParams,
      success: Callback<MediaList[]>,
      error: ApiErrorCallback,
    ): ApiNext | undefined;
    category(
      params: ApiParams,
      success: Callback<MediaList[]>,
      error: ApiErrorCallback,
    ): ApiNext | undefined;
    img(path: string | null | undefined, size?: string): string;
    full<T = FullResponse>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    list<T = MediaList>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    genres<T = unknown>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    search(
      params: ApiParams,
      success: Callback<{ movie?: MediaList; tv?: MediaList }>,
    ): void;
    clear(): void;
    company<T = unknown>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    person<T = unknown>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    favorite(
      params: ApiParams,
      success: Callback<MediaList>,
      error: ApiErrorCallback,
    ): void;
    seasons<T = Loose>(
      tv: MediaCard,
      seasons: number[],
      success: Callback<T>,
    ): void;
    relise<T = unknown>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    menu<T = unknown>(params: ApiParams, success: Callback<T>): void;
    /** Requires a custom source implementing collections(); built-in sources do not. */
    collections<T = unknown>(
      params: ApiParams,
      success: Callback<T>,
      error: ApiErrorCallback,
    ): void;
    menuCategory<T = unknown>(params: ApiParams, success: Callback<T>): void;
    availableDiscovery(): unknown[];
    partPersons(
      parts: Array<ContentPart | false>,
      limit: number,
      type: string,
      shift?: number,
    ): ContentPart;
    partNext(
      parts: Array<ContentPart | false>,
      limit: number,
      loaded: Callback<MediaList[]>,
      empty: () => void,
    ): void;
    partKeyword(
      keyword: { id: number | string; title: string },
      type: string,
      params?: Loose,
    ): ContentPart;
    partKeywords(
      parts: Array<ContentPart | false>,
      type: string,
      shift?: number,
      filter?: Array<number | string>,
      params?: Loose,
    ): ContentPart;
  }

  interface TMDBApi {
    api(url: string): string;
    key(): string;
    image(url: string): string;
    broken(): void;
  }

  type ContentPart = (callback: (data?: MediaList) => void) => void;
  type ContentRowResult =
    | ContentPart
    | MediaList
    | Array<ContentPart | MediaList>;

  interface ContentRow {
    name: string;
    title: string;
    index?: number;
    screen: string | string[];
    call(params: ActivityParams, screen: string): ContentRowResult | undefined;
  }

  interface ContentRowsApi {
    init(): void;
    add(row: ContentRow): void;
    /** Removes by reference, not by name. */
    remove(row: ContentRow): void;
    call(
      screen: string,
      params: ActivityParams,
      calls: Array<ContentPart | MediaList>,
    ): void;
  }

  type FavoriteType =
    | 'like'
    | 'wath'
    | 'book'
    | 'history'
    | 'look'
    | 'viewed'
    | 'scheduled'
    | 'continued'
    | 'thrown';

  interface FavoriteCheck
    extends Partial<Record<FavoriteType, boolean | number | string>> {
    any: boolean;
  }

  interface FavoriteApi {
    listener: Subscription<{
      add: { where: FavoriteType; card: MediaCard };
      added: { where: FavoriteType; card: MediaCard };
      remove: { where: FavoriteType; card: MediaCard; method: 'id' | 'card' };
    }>;
    init(): void;
    add(where: FavoriteType, card: MediaCard, limit?: number): void;
    remove(where: FavoriteType, card: MediaCard): void;
    toggle(where: FavoriteType, card: MediaCard): boolean;
    check(card: MediaCard): FavoriteCheck;
    get(params: { type: FavoriteType; [key: string]: unknown }): MediaCard[];
    clear(where: FavoriteType, card?: MediaCard): void;
    continues(type: MediaType): MediaCard[];
    full(): Record<FavoriteType, Array<string | number>> & {
      card: MediaCard[];
    };
    checkAnyNotHistory(status: FavoriteCheck): boolean;
    all(): Record<FavoriteType, MediaCard[]>;
    read(nolisten?: boolean): void;
    historyActivity(): ActivityParams;
  }

  interface AccountApi {
    Api: {
      load<T = unknown>(
        path: string,
        params?: NetworkParams,
        post?: Loose | false,
      ): Promise<T>;
      plugins(callback: Callback<PluginRecord[]>): void;
      pluginToggle(plugin: PluginRecord, status: number): void;
      user(success?: Callback<Loose>, error?: NetworkErrorCallback): void;
      persons(success?: Callback<Loose[]>, error?: NetworkErrorCallback): void;
      notices(callback: Callback<Loose[]>): void;
    };
    Bookmarks: UnspecifiedModule;
    Profile: UnspecifiedModule;
    Timeline: UnspecifiedModule;
    Permit: {
      readonly account: Loose;
      readonly profile: Loose;
      readonly user: Loose;
      readonly token: string | undefined;
      readonly access: boolean | '' | undefined;
      readonly use: boolean | '' | undefined;
      readonly sync: boolean | '' | undefined;
      readonly child: boolean | '' | undefined;
      readonly child_small: boolean;
    };
    Modal: UnspecifiedModule;
    listener: Subscription;
    network: NetworkRequest;
    hasPremium(): number;
    updateUser(): void;
  }

  // Application and plugins
  interface ManifestPlugin extends Loose {
    type: string;
    name: string;
    subtitle?: string;
    description?: string;
    /** Current Maker Card checks this flag; its menu title comes from name. */
    onContextMenu?: boolean;
    /** Upstream spelling intentionally kept (Lauch, not Launch). */
    onContextLauch?: (card: MediaCard) => void;
  }

  interface ManifestApi {
    author: string;
    github: string;
    app_version: string;
    readonly app_digital: number;
    css_version: string;
    readonly css_digital: number;
    readonly cub_site: string;
    readonly cub_domain: string;
    readonly cub_alive: string;
    readonly cub_mirrors: string[];
    readonly soc_mirrors: string[];
    readonly old_mirrors: string[];
    readonly github_lampa: string;
    readonly qr_site: string;
    readonly qr_device_add: string;
    apk_link_download: string;
    /** Setter appends a plugin to the list rather than replacing it. */
    get plugins(): ManifestPlugin[];
    set plugins(plugin: ManifestPlugin);
  }

  interface PluginRecord extends Loose {
    url: string;
    status: number;
    name?: string;
    author?: string;
    id?: number | string;
  }

  interface PluginApi {
    add(plugin: PluginRecord): void;
    /** Removes the same object returned by get(). */
    remove(plugin: PluginRecord): void;
    get(): PluginRecord[];
    push(plugin: PluginRecord): void;
    save(): void;
    loaded(): string[];
    errors(): string[];
    awaits(): string[];
  }

  interface PlatformApi {
    init(): void;
    get(): string;
    any(): boolean;
    is(name: string | string[]): boolean;
    tv(): boolean;
    tvbox(): boolean;
    mouse(): boolean;
    desktop(): boolean;
    version(name: 'app' | 'android' | 'orsay'): string;
    screen(name: 'tv' | 'mobile' | 'light'): boolean;
    install(what: 'apk'): void;
    macOS(): boolean;
    chromeVersion(): number;
    widgetVersion(): number | string;
  }

  interface LampaSettings extends Loose {
    socket_use?: boolean;
    socket_url?: string | undefined;
    socket_methods?: boolean;
    account_use?: boolean;
    account_sync?: boolean;
    plugins_use?: boolean;
    plugins_store?: boolean;
    torrents_use?: boolean;
    lang_use?: boolean;
    white_use?: boolean;
    read_only?: boolean;
    iptv?: boolean;
    push_state?: boolean;
    feed?: boolean;
    services?: boolean;
    youtube?: boolean;
    geo?: boolean;
    mirrors?: boolean;
    developer?: { enabled: boolean };
    blur_poster?: boolean;
    hide_important_params?: boolean;
    fix_widget?: boolean;
    disable_features?: Record<string, boolean>;
  }

  // Utilities
  interface TimerApi {
    init(): void;
    add(
      interval: number,
      callback: () => void,
      immediate?: boolean,
      background?: boolean,
    ): void;
    remove(callback: () => void): void;
    update(): void;
  }

  interface UtilsApi {
    /** Empty input returns numeric zero; nonempty strings return a string hash. */
    hash(input: ''): 0;
    hash<T extends string>(input: T): '' extends T ? string | 0 : string;
    hash(input?: unknown): string | 0;
    /** Wraps a callback so it runs at most once; later calls return undefined. */
    onceInit<TArgs extends unknown[], TResult>(
      callback: (...args: TArgs) => TResult,
    ): (...args: TArgs) => TResult | undefined;
    addSource<T extends object>(data: T, source: string): T;
    cardImgBackground(card: MediaCard): string;
    clearCard(card: MediaCard): MediaCard;
    clearHtmlTags(value: string): string;
    addUrlComponent(url: string, params: string): string;
    rewriteIfHTTPS(url: string): string;
    fixMirrorLink(url: string): string;
    /** Loads script URLs through callbacks; does not return a Promise. */
    putScriptAsync(
      urls: string[],
      complete?: (() => void) | false,
      error?: Callback<string> | false,
      success?: Callback<string> | false,
      showLogs?: boolean,
    ): void;
    isTouchDevice(): boolean;
    containsJapanese(value: string): boolean;
    trigger(element: DomLike, event: string): void;
    [method: string]: unknown;
  }

  interface ArraysApi {
    clone<T>(value: T): T;
    /** Applies defaults in place; replace=true overwrites existing values. Returns void. */
    extend<T extends object, U extends object>(
      target: T,
      defaults: U,
      replace?: boolean,
    ): void;
    insert<T>(items: T[], index: number, item: T): void;
    remove<T>(items: T[], item: T): void;
    isObject(value: unknown): value is Loose;
    isArray(value: unknown): value is unknown[];
    getKeys(value: object, append?: string[]): string[];
    getValues<T>(value: Record<string, T>, append?: T[]): T[];
    shuffle<T>(items: T[]): T[];
    unique<T>(items: T[]): T[];
    [method: string]: unknown;
  }

  interface Base64Api {
    encode(value: string): string;
    decode(value: string): string;
  }

  // Global Lampa object
  interface API {
    // Events
    Listener: Subscription<AppEventMap>;
    Subscribe: SubscribeFactory;

    // Storage and network
    Storage: StorageApi;
    Reguest: NetworkConstructor;
    Network: NetworkRequest;

    // Components, activities and navigation
    Component: ComponentApi;
    Activity: ActivityApi;
    Router: RouterApi;
    Controller: ControllerApi;
    Keypad: KeypadApi;
    Layer: LayerApi;

    // UI and settings
    Lang: LangApi;
    Template: TemplateApi;
    Scroll: ScrollConstructor;
    Select: SelectApi;
    Loading: LoadingApi;
    Modal: ModalApi;
    Input: InputApi;
    Noty: NotyApi;
    Bell: BellApi;
    Params: SettingParams;
    SettingsApi: SettingsApi;
    Settings: SettingsModuleApi;
    Head: HeadApi;
    Menu: MenuApi;

    // Maker and modules
    Maker: MakerApi;
    MaskHelper: MaskHelperConstructor;
    /** Constructor is defined in upstream src/utils/emit.js. */
    Emit: new () => EmitApi;
    Empty: new (params?: Loose) => EmptyInstance;

    // Player and timeline
    Player: PlayerApi;
    PlayerVideo: PlayerVideoApi;
    PlayerPanel: PlayerPanelApi;
    PlayerPlaylist: PlayerPlaylistApi;
    Timeline: TimelineApi;

    // Content API and account
    Api: ContentApi;
    TMDB: TMDBApi;
    ContentRows: ContentRowsApi;
    Favorite: FavoriteApi;
    Account: AccountApi;

    // Application and plugins
    Manifest: ManifestApi;
    Plugins: PluginApi;
    Platform: PlatformApi;

    // Utilities
    Timer: TimerApi;
    Utils: UtilsApi;
    Arrays: ArraysApi;
    Base64: Base64Api;

    // Other exported modules
    Background: UnspecifiedModule;
    Broadcast: UnspecifiedModule;
    Cache: {
      /** T describes the complete result, including arrays or metadata when requested. */
      getData<T = unknown>(
        store: string,
        key?: string,
        life?: number,
        returnMeta?: boolean,
      ): Promise<T | null>;
      rewriteData(store: string, key: string, value: unknown): Promise<unknown>;
      deleteData(store: string, key: string | IDBKeyRange): Promise<unknown>;
    };
    Color: UnspecifiedModule;
    Console: UnspecifiedModule;
    DB: UnspecifiedConstructor;
    DeviceInput: UnspecifiedModule;
    Endless: UnspecifiedConstructor;
    Event: UnspecifiedConstructor;
    Explorer: new (
      params: ActivityParams,
    ) => {
      appendHead(element: DomLike): void;
      appendFiles(element: DomLike): void;
      render(js: boolean): DomLike;
      destroy(): void;
    };
    Extensions: UnspecifiedModule;
    Files: UnspecifiedConstructor;
    Filter: new (
      params: ActivityParams,
    ) => {
      set(type: 'sort' | 'filter', items: SelectItem[]): void;
      chosen(type: 'sort' | 'filter', items: string[]): void;
      onSelect?: (type: 'sort' | 'filter', item: SelectItem) => void;
      onBack?: () => void;
      render(): JQueryCollection;
      destroy(): void;
    };
    Helper: UnspecifiedModule;
    Iframe: UnspecifiedModule;
    Info: UnspecifiedConstructor;
    NavigationBar: UnspecifiedModule;
    Notice: UnspecifiedModule;
    NoticeClass: UnspecifiedConstructor;
    NoticeClassLampa: UnspecifiedConstructor;
    ParentalControl: UnspecifiedModule;
    Parser: UnspecifiedModule;
    PlayerChat: UnspecifiedModule;
    PlayerFooter: UnspecifiedModule;
    PlayerInfo: UnspecifiedModule;
    PlayerIPTV: UnspecifiedModule;
    Processing: UnspecifiedModule;
    Recomends: UnspecifiedModule;
    RemoteHelper: UnspecifiedModule;
    Screensaver: UnspecifiedModule;
    Search: UnspecifiedModule;
    Socket: UnspecifiedModule;
    Speedtest: UnspecifiedModule;
    Status: UnspecifiedConstructor;
    StorageMenager: UnspecifiedModule;
    Tizen: UnspecifiedModule;
    TimeTable: UnspecifiedModule;
    Torserver: UnspecifiedModule;
    Torrent: UnspecifiedModule;
    VPN: UnspecifiedModule;
    WebOSLauncher: UnspecifiedModule;
    Worker: UnspecifiedModule;
    YouTube: UnspecifiedModule;
    Android: UnspecifiedModule;
  }
}

// Browser globals
interface Window {
  /** API provided by the host application. */
  Lampa: LampaTypes.API;
  /** UI modules are initialized when this flag is true. */
  appready?: boolean;
  lampa_settings?: LampaTypes.LampaSettings;
}

/** Extra DOM methods installed by src/utils/define/define.js. */
interface Element {
  find(selector: string): Element | null;
  html(value: string | Node): this;
  addClass(classes: string): this;
  removeClass(classes: string): this;
  /** Upstream requires the state; omitting it removes the class. */
  toggleClass(classes: string, state: boolean): this;
  hasClass(className: string): boolean;
  empty(): this;
  on(
    events: string,
    handler: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions | boolean,
  ): this;
}

declare const Lampa: Window['Lampa'];

interface HTMLElement {
  Scroll?: LampaTypes.ScrollInstance;
}
