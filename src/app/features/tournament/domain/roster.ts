/** Turns a spreadsheet paste or CSV into one combatant name per line. */
export function rosterFromTable(raw: string): string {
  const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  const delimiter = lines.some((line) => line.includes('\t'))
    ? '\t'
    : lines.some((line) => line.includes(';'))
      ? ';'
      : lines.some((line) => line.includes(','))
        ? ','
        : null;
  if (!delimiter) return lines.join('\n');

  const rows = lines.map((line) => splitRow(line, delimiter));
  const header = rows[0]?.map((cell) => cell.toLowerCase()) ?? [];
  const named = header.findIndex((cell) => /nombre|name|fighter|combatiente|atleta/.test(cell));
  const start = named >= 0 ? 1 : 0;
  const column = named >= 0 ? named : 0;
  return rows
    .slice(start)
    .map((row) => row[column]?.trim() ?? '')
    .filter(Boolean)
    .join('\n');
}

function splitRow(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === delimiter && !quoted) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}
