/** One in-flight export. `abort()` cancels recorders and GIF workers before the GPU is released. */
export class ExportJob {
  private readonly controller = new AbortController();
  readonly signal = this.controller.signal;

  abort(): void {
    this.controller.abort();
  }

  throwIfAborted(): void {
    if (this.signal.aborted) throw new DOMException('Exportación cancelada.', 'AbortError');
  }
}
