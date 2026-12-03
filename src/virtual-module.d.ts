declare module 'virtual:plugins' {
  import type { PluginConfig, PluginDef } from '@/types/plugins';

  type Plugin = PluginDef<unknown, unknown, unknown, PluginConfig>;

  export const mainPluginImporters: Record<
    string,
    (() => Promise<Plugin>) | undefined
  >;
  export const mainPluginNames: () => Promise<string[]>;
  export const preloadPluginImporters: Record<
    string,
    (() => Promise<Plugin>) | undefined
  >;
  export const rendererPluginImporters: Record<
    string,
    (() => Promise<Plugin>) | undefined
  >;

  export const allPlugins: () => Promise<
    Record<string, Omit<Plugin, 'backend' | 'preload' | 'renderer'>>
  >;
}

declare module 'virtual:i18n' {
  import type { LanguageResources } from '@/i18n/resources/@types';

  export const availableLanguages: readonly string[];
  export const languageMetadata: Record<
    string,
    { name: string; localName: string }
  >;
  export const languageResources: (
    languages: readonly string[],
  ) => Promise<LanguageResources>;
}
