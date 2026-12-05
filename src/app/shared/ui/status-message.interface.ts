export type StatusSource = 'generate' | 'json' | 'general';

export interface StatusMessage {
  readonly text: string;
  readonly error: boolean;
  readonly source?: StatusSource;
}
