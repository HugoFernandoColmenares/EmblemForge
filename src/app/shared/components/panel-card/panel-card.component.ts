import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-panel-card',
  templateUrl: './panel-card.component.html',
  styleUrl: './panel-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelCardComponent {
  readonly title = input.required<string>();
}
