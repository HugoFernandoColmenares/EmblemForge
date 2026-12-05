export function describeJsonError(error: unknown, source: string): string {
  if (!(error instanceof SyntaxError)) {
    return error instanceof Error ? error.message : 'No se pudo leer el JSON.';
  }

  const lineColumn = /line (\d+) column (\d+)/i.exec(error.message);
  if (lineColumn) {
    return `El JSON no es válido (línea ${lineColumn[1]}, columna ${lineColumn[2]}). Revisa comas, comillas y llaves.`;
  }

  const position = /position (\d+)/i.exec(error.message);
  if (position) {
    const { line, column } = indexToLineColumn(source, Number(position[1]));
    return `El JSON no es válido (línea ${line}, columna ${column}). Revisa comas, comillas y llaves.`;
  }

  if (/end of (JSON|input)/i.test(error.message) || /eof/i.test(error.message)) {
    return 'El JSON está incompleto. Cierra llaves, corchetes y comillas.';
  }

  return 'El JSON no es válido. Revisa comas, comillas y llaves.';
}

export function indexToLineColumn(source: string, index: number): { line: number; column: number } {
  const safe = Math.max(0, Math.min(index, source.length));
  const until = source.slice(0, safe);
  const line = until.split('\n').length;
  const lastBreak = until.lastIndexOf('\n');
  const column = lastBreak === -1 ? safe + 1 : safe - lastBreak;
  return { line, column };
}
