import { Injectable, inject } from '@angular/core';
import { DownloadService } from '@core/services/download.service';
import { errorMessage } from '@shared/util/dom-value';

@Injectable({ providedIn: 'root' })
export class ExportController {
  private readonly downloads = inject(DownloadService);

  async save(filename: string, produce: () => Promise<Blob | null | undefined>): Promise<string | null> {
    try {
      const blob = await produce();
      if (!blob) return null;
      this.downloads.save(blob, filename);
      return null;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null;
      return errorMessage(error, 'No se pudo exportar.');
    }
  }
}
