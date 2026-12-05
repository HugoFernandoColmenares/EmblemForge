import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { StudioSummary } from '@core/interfaces/studio.interface';

@Component({
  selector: 'app-studio-card',
  imports: [RouterLink],
  templateUrl: './studio-card.component.html',
  styleUrl: './studio-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudioCardComponent {
  readonly studio = input.required<StudioSummary>();
}
