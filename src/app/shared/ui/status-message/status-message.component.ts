import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-status-message',
  templateUrl: './status-message.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusMessageComponent {
  readonly text = input('');
  readonly error = input(false);
  readonly messageId = input<string | undefined>(undefined);
}
