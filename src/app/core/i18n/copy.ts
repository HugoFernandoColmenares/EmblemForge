export function navLabels(): { home: string; forge: string; codex: string; overlay: string } {
  return {
    home: $localize`:@@nav.home:Inicio`,
    forge: $localize`:@@nav.forge:La Forja`,
    codex: $localize`:@@nav.codex:El Códice`,
    overlay: $localize`:@@nav.overlay:El Marcador`,
  };
}

export function homeCopy(): { title: string; lede: string; kit: string; save: string } {
  return {
    title: $localize`:@@home.title:Arma el emblema, el cuadro y el marcador del torneo.`,
    lede: $localize`:@@home.lede:Un mismo escritorio para la identidad del evento: el escudo animado, el pergamino del cuadro y el tanteo que sale al directo. Todo se queda en este navegador.`,
    kit: $localize`:@@home.kit:Kit del evento`,
    save: $localize`:@@home.save:Guardar kit`,
  };
}

export function studioCopy(): { forge: string; codex: string; overlay: string; forgeSummary: string; codexSummary: string; overlaySummary: string } {
  return {
    forge: $localize`:@@studio.forge:La Forja`,
    codex: $localize`:@@studio.codex:El Códice`,
    overlay: $localize`:@@studio.overlay:El Marcador`,
    forgeSummary: $localize`:@@studio.forgeSummary:Arma el emblema del torneo: extrúyelo, anímalo y séllalo en WebM o GIF.`,
    codexSummary: $localize`:@@studio.codexSummary:Escribe el cuadro, marca vencedores y deja que el pergamino cuente el torneo.`,
    overlaySummary: $localize`:@@studio.overlaySummary:Lleva el tanteo del asalto y sella un PNG transparente para OBS.`,
  };
}

export function currentLocale(): 'es' | 'en' {
  if (typeof localStorage === 'undefined') return 'es';
  return localStorage.getItem('emblemforge.locale') === 'en' ? 'en' : 'es';
}

export function chooseLocale(locale: 'es' | 'en'): void {
  localStorage.setItem('emblemforge.locale', locale);
  location.reload();
}
