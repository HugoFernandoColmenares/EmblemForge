async function boot(): Promise<void> {
  const english = typeof localStorage !== 'undefined' && localStorage.getItem('emblemforge.locale') === 'en';
  if (english) {
    const { loadTranslations } = await import('@angular/localize');
    const { EN_TRANSLATIONS } = await import('./locale/en');
    loadTranslations(EN_TRANSLATIONS);
  }
  const { bootstrapApplication } = await import('@angular/platform-browser');
  const { App } = await import('./app/app');
  const { createAppConfig } = await import('./app/app.config');
  if (typeof document !== 'undefined') document.documentElement.lang = english ? 'en' : 'es';
  await bootstrapApplication(App, createAppConfig(!english));
}

void boot();
