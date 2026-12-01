// A4 landscape at 96 CSS px per inch.
const PAGE_WIDTH_PX = 1123;
const PAGE_HEIGHT_PX = 794;
const PAGE_PADDING_PX = 45; // 12mm, the same as the print stylesheet.

// Draws the invoice on an A4 sheet offscreen, so screen width never changes the layout.
async function renderInvoicePdf(invoice: HTMLElement): Promise<Blob> {
  // Loaded on click, so the PDF libraries do not slow down the first page load.
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);
  await document.fonts.ready;
  const stage = document.createElement("div");
  stage.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_WIDTH_PX}px;height:${PAGE_HEIGHT_PX}px;`;
  const sheet = invoice.cloneNode(true) as HTMLElement;
  sheet.style.cssText = `width:100%;height:100%;max-width:none;aspect-ratio:auto;margin:0;padding:${PAGE_PADDING_PX}px;border:0;box-shadow:none;`;
  stage.appendChild(sheet);
  document.body.appendChild(stage);
  try {
    const canvas = await html2canvas(sheet, { scale: 3, backgroundColor: "#ffffff" });
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 297, 210);
    return pdf.output("blob");
  } finally {
    stage.remove();
  }
}

// Prints a PDF, not the page: the browser adds no date, title or address to a PDF.
export async function printInvoicePdf(invoice: HTMLElement): Promise<void> {
  const url = URL.createObjectURL(await renderInvoicePdf(invoice));
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;";
  frame.src = url;
  await new Promise<void>((resolve) => {
    frame.onload = () => resolve();
    document.body.appendChild(frame);
  });
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
  // The print dialog reads the file after print() returns, so the frame stays for a while.
  window.setTimeout(() => {
    frame.remove();
    URL.revokeObjectURL(url);
  }, 60_000);
}

export async function downloadInvoicePdf(invoice: HTMLElement, fileName: string): Promise<void> {
  const url = URL.createObjectURL(await renderInvoicePdf(invoice));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
