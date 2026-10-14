export default function downloadCSV(filename, data) {
  if (!data?.length) return;
  const headers = Object.keys(data[0]);
  const escape = value => `"${String(value ?? '').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')}"`;
  const rows = [headers, ...data.map(row => headers.map(key => row[key]))];
  const url = URL.createObjectURL(new Blob(['\uFEFF', rows.map(row => row.map(escape).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8;'}));
  const link = document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
