/* ---------- Handing the player a file ---------- */
// An iPhone keeps a file more reliably through its share sheet, above all from the home screen.
export const canShare = (file) =>
  matchMedia("(pointer:coarse)").matches && !!navigator.canShare?.({ files: [file] });

// Returns the file's name if it went to their downloads.
export async function handOver(file) {
  if (canShare(file)) {
    try {
      await navigator.share({ files: [file] });
      return "";
    } catch (e) {
      if (e.name === "AbortError") return "";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return file.name;
}

const two = (n) => String(n).padStart(2, "0");
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
