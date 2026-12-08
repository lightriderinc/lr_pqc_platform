/** Saves text as a file in the browser, with no request. */
export function downloadFile(value: string, filename: string, mimeType = "text/plain") {
  const blob = new Blob([value], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
