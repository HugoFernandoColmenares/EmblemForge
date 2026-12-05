import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_LINKS } from '@core/data/navigation.data';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  protected readonly links = NAV_LINKS;
  protected readonly navOpen = signal(false);

  protected skipContent(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('contenido');
    if (!main) return;
    main.focus();
  }
}
