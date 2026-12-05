interface VitalSample {
  readonly name: string;
  readonly value: number;
}

export function watchVitals(): void {
  if (typeof PerformanceObserver === 'undefined') return;
  const samples: VitalSample[] = [];
  const remember = (name: string, value: number): void => {
    samples.push({ name, value: Math.round(value) });
    try {
      sessionStorage.setItem('emblemforge.vitals', JSON.stringify(samples.slice(-12)));
    } catch {
      /* El informe es opcional si el almacenamiento está bloqueado. */
    }
  };
  observe('largest-contentful-paint', (entry) => remember('LCP', entry.startTime));
  observe('layout-shift', (entry) => {
    const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
    if (!shift.hadRecentInput && typeof shift.value === 'number') remember('CLS', shift.value * 1000);
  });
  observe('event', (entry) => {
    const timing = entry as PerformanceEntry & { interactionId?: number; duration: number };
    if (timing.interactionId) remember('INP', timing.duration);
  });
}

function observe(type: string, take: (entry: PerformanceEntry) => void): void {
  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) take(entry);
    });
    observer.observe({ type, buffered: true });
  } catch {
    /* Este navegador no expone esa métrica. */
  }
}
