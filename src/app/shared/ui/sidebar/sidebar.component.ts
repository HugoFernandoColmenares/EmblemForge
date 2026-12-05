import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

const FOLD_KEY = 'emblemforge.sidebar-folded';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly locked = input(false);
  protected readonly folded = signal(readFolded());

  protected toggle(): void {
    this.folded.update((folded) => {
      const next = !folded;
      try {
        sessionStorage.setItem(FOLD_KEY, next ? '1' : '0');
      } catch {
        /* La sesión puede estar bloqueada; el pliegue sigue en esta vista. */
      }
      return next;
    });
  }
}

function readFolded(): boolean {
  try {
    return sessionStorage.getItem(FOLD_KEY) === '1';
  } catch {
    return false;
  }
}
