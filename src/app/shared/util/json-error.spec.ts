import { describe, expect, it } from 'vitest';
import { describeJsonError, indexToLineColumn } from './json-error';

describe('describeJsonError', () => {
  it('maps a SyntaxError with a position to Spanish line and column', () => {
    const source = '{\n  "titulo":';
    const error = new SyntaxError('Unexpected end of JSON input at position 14');
    expect(describeJsonError(error, source)).toMatch(/línea 2, columna /);
    expect(describeJsonError(error, source)).not.toMatch(/Unexpected/);
  });

  it('maps an incomplete document without a position', () => {
    expect(describeJsonError(new SyntaxError('Unexpected end of JSON input'), '{}')).toMatch(/incompleto/);
  });
});

describe('indexToLineColumn', () => {
  it('counts lines from a character index', () => {
    expect(indexToLineColumn('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
  });
});
