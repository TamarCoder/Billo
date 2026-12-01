import {
  useEffect,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import { useInvoiceMutations } from "@/hooks/api/useInvoiceMutations";
import { downloadInvoicePdf } from "@/lib/invoicePdf";
import type { InvoiceRecord } from "@/types/invoice";

interface UseExportHistoryPdfOptions {
  pdfRecord: InvoiceRecord | null;
  documentRef: RefObject<HTMLDivElement | null>;
  setPdfRecord: Dispatch<SetStateAction<InvoiceRecord | null>>;
  setError: Dispatch<SetStateAction<string>>;
}

export function useExportHistoryPdf({
  pdfRecord,
  documentRef,
  setPdfRecord,
  setError,
}: UseExportHistoryPdfOptions) {
  const { changeInvoiceStatus } = useInvoiceMutations();
  useEffect(() => {
    if (!pdfRecord) return;
    const frame = requestAnimationFrame(() => {
      void (async () => {
        try {
          if (window.electron) {
            const result = await window.electron.exportInvoicePdf();
            if (result.status !== "saved") return;
          } else {
            const invoice = documentRef.current?.firstElementChild;
            if (!invoice) return;
            await downloadInvoicePdf(invoice as HTMLElement, "invoice.pdf");
          }
          await changeInvoiceStatus(pdfRecord.id, { status: "printed" });
          setError("");
        } catch (error) {
          setError(
            error instanceof Error
              ? error.message
              : "PDF-ის ექსპორტი ვერ მოხერხდა. სცადეთ ხელახლა.",
          );
        } finally {
          setPdfRecord(null);
        }
      })();
    });
    return () => cancelAnimationFrame(frame);
  }, [changeInvoiceStatus, documentRef, pdfRecord, setError, setPdfRecord]);
}
