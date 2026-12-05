import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { studioList } from '@core/data/studios.data';
import { loadEventKit, saveEventKit, type EventKit } from '@core/event/event-kit';
import { homeCopy } from '@core/i18n/copy';
import { StudioCardComponent } from '@shared/ui/studio-card/studio-card.component';

@Component({
  selector: 'app-home-page',
  imports: [StudioCardComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page-home' },
})
export class HomePage {
  protected readonly studios = studioList();
  protected readonly copy = homeCopy();
  protected readonly kit = signal<EventKit>(loadEventKit());
  protected readonly notice = signal('');

  protected patch(partial: Partial<EventKit>): void {
    this.kit.update((current) => ({ ...current, ...partial }));
  }

  protected text(event: Event): string {
    const target = event.target;
    return target instanceof HTMLInputElement ? target.value : '';
  }

  protected save(): void {
    const next = saveEventKit(this.kit());
    this.kit.set(next);
    this.notice.set(next.title ? `Kit guardado: ${next.title}` : 'Kit guardado.');
  }

  protected async emblem(event: Event): Promise<void> {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 320_000) {
      this.notice.set('El emblema tiene que ser una imagen de menos de 320 KB.');
      return;
    }
    const dataUrl = await readDataUrl(file);
    this.patch({ emblemName: file.name, emblemDataUrl: dataUrl });
  }

  protected clearEmblem(): void {
    this.patch({ emblemName: '', emblemDataUrl: null });
  }
}

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer el emblema.'));
    reader.readAsDataURL(file);
  });
}
