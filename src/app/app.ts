import { afterNextRender, ChangeDetectionStrategy, Component, DOCUMENT, REQUEST, computed, effect, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { watchVitals } from '@core/vitals';
import { FooterComponent } from '@shared/ui/footer/footer.component';
import { HeaderComponent } from '@shared/ui/header/header.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);
  private readonly request = inject(REQUEST, { optional: true });
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly chromeless = computed(() => this.url().startsWith('/overlay/output'));
  protected readonly showFooter = computed(() => {
    if (this.chromeless()) return false;
    const path = this.url().split('?')[0];
    return !(path.startsWith('/forge') || path.startsWith('/codex') || path.startsWith('/overlay'));
  });

  constructor() {
    afterNextRender(() => watchVitals());
    effect(() => {
      const path = this.url().split('?')[0] || '/';
      let route = this.router.routerState.root;
      while (route.firstChild) route = route.firstChild;
      const data = route.snapshot.data;
      const description = typeof data['description'] === 'string'
        ? data['description']
        : 'Estudio para animar emblemas 3D, cuadros de torneo en pergamino y overlays de combate.';
      const canonicalPath = typeof data['canonical'] === 'string' ? data['canonical'] : path;
      const origin = this.origin();
      const canonical = `${origin}${canonicalPath}`;
      this.meta.updateTag({ name: 'description', content: description });
      this.meta.updateTag({ property: 'og:title', content: this.title.getTitle() });
      this.meta.updateTag({ property: 'og:description', content: description });
      this.meta.updateTag({ property: 'og:image', content: `${origin}/og.png` });
      this.meta.updateTag({ property: 'og:url', content: canonical });
      this.meta.updateTag({ property: 'og:type', content: 'website' });
      let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = this.document.createElement('link');
        link.rel = 'canonical';
        this.document.head.appendChild(link);
      }
      link.href = canonical;
    });
  }

  private origin(): string {
    const host = this.request?.headers.get('host');
    if (host) {
      const proto = this.request?.headers.get('x-forwarded-proto') ?? 'http';
      return `${proto}://${host}`;
    }
    if (typeof location !== 'undefined' && location.origin) return location.origin;
    return '';
  }
}
