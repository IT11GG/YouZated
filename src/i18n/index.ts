import i18next, { init, t as i18t, changeLanguage } from 'i18next';
import { languageResources } from 'virtual:i18n';

export const APPLICATION_NAME = 'YouZated';

export const loadI18n = async () =>
  await init({
    resources: {},
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

export const setLanguage = async (language: string) => {
  const resources = await languageResources([language, 'en']);
  for (const [code, resource] of Object.entries(resources)) {
    i18next.addResourceBundle(
      code,
      'translation',
      resource.translation,
      true,
      true,
    );
  }
  await changeLanguage(language);
};

export const t = i18t.bind(i18next);
