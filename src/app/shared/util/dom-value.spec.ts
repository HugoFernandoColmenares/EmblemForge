import { describe, expect, it } from 'vitest';
import { inputNumber } from './dom-value';

function numberEvent(value: string): Event {
  const input = document.createElement('input');
  input.value = value;
  return { target: input } as unknown as Event;
}

describe('inputNumber', () => {
  it('keeps the previous value when the field is cleared', () => {
    expect(inputNumber(numberEvent(''), 3.5)).toBe(3.5);
    expect(inputNumber(numberEvent('   '), 3.5)).toBe(3.5);
  });

  it('parses a finite number', () => {
    expect(inputNumber(numberEvent('2.5'), 0)).toBe(2.5);
  });
});
