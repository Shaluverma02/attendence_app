export function parseStudentCSV(text) {
  const rows = []; let row = []; let field = ''; let quoted = false;
  const finish = () => { row.push(field); field = ''; if (row.some(value => value.trim())) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === ',' && !quoted) { row.push(field); field = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && text[i + 1] === '\n') i++; finish(); }
    else field += char;
  }
  if (quoted) throw new Error('A quoted CSV field is not closed.');
  finish();
  if (rows.length < 2) throw new Error('Include a header and at least one student row.');
  const headers = rows.shift().map(value => value.replace(/^\uFEFF/, '').trim());
  const required = ['name','email','rollNumber','branch','course','semester'];
  if (required.some(header => !headers.includes(header))) throw new Error(`Required headers: ${required.join(', ')}`);
  return rows.map((values, index) => {
    if (values.length !== headers.length) throw new Error(`Row ${index + 2} has an incorrect number of columns.`);
    const student = Object.fromEntries(headers.map((header, i) => [header, values[i].trim()]));
    if (required.some(header => !student[header])) throw new Error(`Row ${index + 2} has missing required fields.`);
    return student;
  });
}
