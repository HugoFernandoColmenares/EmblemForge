import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { navigationLinks } from '@core/data/navigation.data';
import { chooseLocale as applyLocale, currentLocale } from '@core/i18n/copy';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  protected readonly links = navigationLinks();
  protected readonly navOpen = signal(false);
  protected readonly locale = currentLocale();
  protected chooseLocale(locale: 'es' | 'en'): void {
    if (locale !== this.locale) applyLocale(locale);
  }

  protected skipContent(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('contenido');
    if (!main) return;
    main.focus();
  }
}
