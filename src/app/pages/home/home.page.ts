import { ChangeDetectionStrategy, Component } from '@angular/core';
import { STUDIOS } from '@core/data/studios.data';
import { StudioCardComponent } from '@shared/components/studio-card/studio-card.component';

@Component({
  selector: 'app-home-page',
  imports: [StudioCardComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page-home' },
})
export class HomePage {
  protected readonly studios = STUDIOS;
}
