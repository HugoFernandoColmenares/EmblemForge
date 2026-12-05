import { InjectionToken } from '@angular/core';
import type { ParchmentRenderer } from '@features/tournament/infrastructure/parchment-renderer';

export const PARCHMENT_RENDERER = new InjectionToken<ParchmentRenderer>('PARCHMENT_RENDERER');
