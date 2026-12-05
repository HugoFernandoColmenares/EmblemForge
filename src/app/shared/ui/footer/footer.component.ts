import { afterNextRender, ChangeDetectionStrategy, Component, signal } from '@angular/core';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  private promptEvent: InstallPrompt | null = null;
  protected readonly installable = signal(false);

  constructor() {
    afterNextRender(() => {
      window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        this.promptEvent = event as InstallPrompt;
        this.installable.set(true);
      });
    });
  }

  protected async install(): Promise<void> {
    await this.promptEvent?.prompt();
    this.installable.set(false);
    this.promptEvent = null;
  }
}
