import { createRenderer } from '@/utils';
import { waitForElement } from '@/utils/wait-for-element';

import { disposeReactiveRoot } from './reactive-root';
import { setConfig, setCurrentTime } from './renderer';
import { fetchLyrics } from './store';
import { selectors, tabStates } from './utils';

import type { SyncedLyricsPluginConfig } from '../types';
import type { SongInfo } from '@/providers/song-info';
import type { RendererContext } from '@/types/contexts';
import type { MusicPlayer } from '@/types/music-player';

export let _ytAPI: MusicPlayer | null = null;
export let netFetch: (
  url: string,
  init?: RequestInit,
) => Promise<[number, string, Record<string, string>]>;

let isLyricsTabSelected = false;
let updateTimestampInterval: ReturnType<typeof setInterval> | undefined;

const updateTimestamp = () =>
  setCurrentTime((_ytAPI?.getCurrentTime() ?? 0) * 1000);

const updateTimestampPolling = () => {
  if (isLyricsTabSelected && !document.hidden) {
    if (!updateTimestampInterval) {
      updateTimestamp();
      updateTimestampInterval = setInterval(updateTimestamp, 100);
    }
  } else if (updateTimestampInterval) {
    clearInterval(updateTimestampInterval);
    updateTimestampInterval = undefined;
  }
};

export const renderer = createRenderer<
  {
    observerCallback: MutationCallback;
    observer?: MutationObserver;
    videoDataChange: () => Promise<void>;
  },
  SyncedLyricsPluginConfig
>({
  onConfigChange(newConfig) {
    setConfig(newConfig);
  },

  observerCallback(mutations: MutationRecord[]) {
    for (const mutation of mutations) {
      const header = mutation.target as HTMLElement;

      switch (mutation.attributeName) {
        case 'disabled':
          header.removeAttribute('disabled');
          break;
        case 'aria-selected':
          isLyricsTabSelected = header.ariaSelected === 'true';
          updateTimestampPolling();
          tabStates[header.ariaSelected ?? 'false']();
          break;
      }
    }
  },

  async onPlayerApiReady(api: MusicPlayer) {
    _ytAPI = api;

    api.addEventListener('videodatachange', this.videoDataChange);

    await this.videoDataChange();
  },
  async videoDataChange() {
    // prettier-ignore
    this.observer ??= new MutationObserver(this.observerCallback);
    this.observer.disconnect();

    // Force the lyrics tab to be enabled at all times.
    const header = await waitForElement<HTMLElement>(selectors.head);
    {
      header.removeAttribute('disabled');
      tabStates[header.ariaSelected ?? 'false']();
    }

    this.observer.observe(header, { attributes: true });
    header.removeAttribute('disabled');

    isLyricsTabSelected = header.ariaSelected === 'true';
    updateTimestampPolling();
  },

  async start(ctx: RendererContext<SyncedLyricsPluginConfig>) {
    netFetch = ctx.ipc.invoke.bind(ctx.ipc, 'synced-lyrics:fetch');

    setConfig(await ctx.getConfig());
    document.addEventListener('visibilitychange', updateTimestampPolling);

    ctx.ipc.on('peard:update-song-info', (info: SongInfo) => {
      fetchLyrics(info);
    });
  },

  stop() {
    document.removeEventListener('visibilitychange', updateTimestampPolling);
    isLyricsTabSelected = false;
    updateTimestampPolling();
    _ytAPI = null;
    disposeReactiveRoot();
  },
});
