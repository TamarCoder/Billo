import { useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ConfirmDelete } from "@/components/ConfirmDelete/ConfirmDelete";
import { Card } from "@/components/Card/Card";
import { DatePicker } from "@/components/DatePicker/DatePicker";
import { MonthYearPicker } from "@/components/MonthYearPicker/MonthYearPicker";
import type { InvoiceDocumentProps } from "@/components/InvoiceDocument/InvoiceDocument";
import { templateOfInvoice } from "@/invoiceTemplates/registry";
import { InvoiceHistoryTable } from "@/components/InvoiceHistoryTable/InvoiceHistoryTable";
import { INVOICE_STATUS_OPTIONS } from "@/components/InvoiceHistoryTable/invoiceStatus";
import { Button } from "@/ui/Button/Button";
import { Input } from "@/ui/Input/Input";
import { Pagination } from "@/ui/Pagination/Pagination";
import { Dropdown } from "@/ui/Dropdown/Dropdown";
import { useHistoryData } from "@/hooks/useHistoryData";
import { useHistoryPageState } from "@/hooks/useHistoryPageState";
import { useExportHistoryPdf } from "@/hooks/useExportHistoryPdf";
import { INVOICE_EDIT_ID_KEY } from "@/lib/invoiceStorage";
import { formatGeorgianMonthYear } from "@/lib/georgianMonth";
import { useInvoices } from "@/hooks/api/useInvoices";
import { useCompanies } from "@/hooks/api/useCompanies";
import { useInvoiceMutations } from "@/hooks/api/useInvoiceMutations";
import type { InvoiceRecord } from "@/types/invoice";
import styles from "./page.module.scss";

const ITEMS_PER_PAGE = 7;

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}.${month}.${year}` : value;
}

// Old and new invoices are redrawn with the template they were made with.
function PdfDocument(props: InvoiceDocumentProps & { templateKey?: string }) {
  const { templateKey, ...rest } = props;
  const Document = templateOfInvoice(templateKey).document;
  return <Document {...rest} />;
}

export default function History() {
  const navigate = useNavigate();
  const { data: records = [], error: loadError } = useInvoices();
  const { data: registeredCompanies = [], error: companiesLoadError } =
    useCompanies();
  const { deleteInvoice: removeInvoice } = useInvoiceMutations();
  const {
    search,
    setSearch,
    reportingMonth,
    setReportingMonth,
    date,
    setDate,
    company,
    setCompany,
    status,
    setStatus,
    currentPage,
    setCurrentPage,
    pdfRecord,
    setPdfRecord,
    error,
    setError,
  } = useHistoryPageState();
  const pdfDocumentRef = useRef<HTMLDivElement>(null);
  useExportHistoryPdf({
    pdfRecord,
    documentRef: pdfDocumentRef,
    setPdfRecord,
    setError,
  });

  const { companies, filteredRecords, page, totalPages, visibleRecords } =
    useHistoryData({
      records,
      registeredCompanies,
      search,
      reportingMonth,
      date,
      company,
      status,
      currentPage,
      itemsPerPage: ITEMS_PER_PAGE,
    });

  const [recordToDelete, setRecordToDelete] = useState<InvoiceRecord | null>(
    null,
  );

  const removeRecord = async (record: InvoiceRecord) => {
    try {
      await removeInvoice(record.id);
      setCurrentPage((page) =>
        Math.min(
          page,
          Math.max(1, Math.ceil((filteredRecords.length - 1) / ITEMS_PER_PAGE)),
        ),
      );
      setError("");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "ინვოისის წაშლა ვერ მოხერხდა.",
      );
    }
  };

  const editRecord = (record: InvoiceRecord) => {
    try {
      window.localStorage.setItem(INVOICE_EDIT_ID_KEY, record.id);
      navigate("/invoice");
    } catch {
      setError("ინვოისის გასახსნელად მომზადება ვერ მოხერხდა.");
    }
  };

  return (
    <main className={styles.page}>
      <nav className={styles.breadcrumb} aria-label="მდებარეობა">
        <div className={styles.breadcrumbPath}>
          <span>ისტორია</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page">ინვოისების ისტორია</span>
        </div>
        <div className={styles.pageActions}>
          <label className={styles.searchField}>
            <Search
              className={styles.searchIcon}
              size={17}
              aria-hidden="true"
            />
            <Input
              className={styles.searchInput}
              size="sm"
              type="search"
              aria-label="ინვოისის ძებნა"
              placeholder="ძებნა ნომრით ან კომპანიით..."
              value={search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setCurrentPage(1);
              }}
            />
          </label>
          <Button
            size="sm"
            leadingIcon={<Plus size={16} />}
            onClick={() => navigate("/invoice")}
          >
            ახალი ინვოისი
          </Button>
        </div>
      </nav>

      <Card className={styles.historyCard} padding="sm">
        <div className={styles.filters} aria-label="ინვოისების ფილტრები">
          <div className={`${styles.filter} ${styles.reportingMonthFilter}`}>
            <label htmlFor="history-reporting-month-filter">
              საანგარიშო პერიოდი
            </label>
            <div className={styles.dateFilterControl}>
              <MonthYearPicker
                id="history-reporting-month-filter"
                className={styles.filterDatePicker}
                value={reportingMonth}
                placeholder="ყველა პერიოდი"
                aria-label="საანგარიშო პერიოდით გაფილტვრა"
                onChange={(value) => {
                  setReportingMonth(value);
                  setCurrentPage(1);
                }}
              />
              {reportingMonth && (
                <button
                  type="button"
                  className={styles.clearDateButton}
                  aria-label="საანგარიშო პერიოდის ფილტრის გასუფთავება"
                  onClick={() => {
                    setReportingMonth("");
                    setCurrentPage(1);
                  }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <div className={`${styles.filter} ${styles.dateFilter}`}>
            <label htmlFor="history-date-filter">თარიღი</label>
            <div className={styles.dateFilterControl}>
              <DatePicker
                id="history-date-filter"
                className={styles.filterDatePicker}
                value={date}
                displayFormat="numeric"
                placeholder="ყველა თარიღი"
                aria-label="გაგზავნის თარიღით გაფილტვრა"
                onChange={(value) => {
                  setDate(value);
                  setCurrentPage(1);
                }}
              />
              {date && (
                <button
                  type="button"
                  className={styles.clearDateButton}
                  aria-label="თარიღის ფილტრის გასუფთავება"
                  onClick={() => {
                    setDate("");
                    setCurrentPage(1);
                  }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <div className={`${styles.filter} ${styles.companyFilter}`}>
            <span>კომპანია</span>
            <Dropdown
              className={styles.filterSelect}
              aria-label="კომპანიის მიხედვით გაფილტვრა"
              options={[
                { value: "", label: "ყველა" },
                ...companies.map((item) => ({ value: item, label: item })),
              ]}
              value={company}
              onChange={(value) => {
                setCompany(value);
                setCurrentPage(1);
              }}
            />
          </div>
          <div className={`${styles.filter} ${styles.statusFilter}`}>
            <span>სტატუსი</span>
            <Dropdown
              className={styles.filterSelect}
              aria-label="სტატუსის მიხედვით გაფილტვრა"
              options={[
                { value: "", label: "ყველა" },
                ...Object.entries(INVOICE_STATUS_OPTIONS).map(
                  ([value, option]) => ({
                    value,
                    label: option.label,
                  }),
                ),
              ]}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setCurrentPage(1);
              }}
            />
          </div>
          <span className={styles.filterSummary}>
            {filteredRecords.length} ინვოისი
          </span>
        </div>

        {(error ||
          (loadError instanceof Error
            ? loadError.message
            : loadError
              ? "ინვოისების ჩატვირთვა ვერ მოხერხდა."
              : companiesLoadError instanceof Error
                ? companiesLoadError.message
                : companiesLoadError
                  ? "კომპანიების ჩატვირთვა ვერ მოხერხდა."
                  : "")) && (
          <p className={styles.error} role="alert">
            {error ||
              (loadError instanceof Error
                ? loadError.message
                : loadError
                  ? "ინვოისების ჩატვირთვა ვერ მოხერხდა."
                  : companiesLoadError instanceof Error
                    ? companiesLoadError.message
                    : "კომპანიების ჩატვირთვა ვერ მოხერხდა.")}
          </p>
        )}

        <InvoiceHistoryTable
          records={visibleRecords}
          onEdit={editRecord}
          onExportPdf={setPdfRecord}
          onDelete={setRecordToDelete}
          emptyMessage={
            records.length === 0
              ? "შენახული ინვოისები ჯერ არ არის."
              : "მითითებული კრიტერიუმებით ინვოისი ვერ მოიძებნა."
          }
        />

        {filteredRecords.length > ITEMS_PER_PAGE && (
          <Pagination
            className={styles.pagination}
            currentPage={page}
            totalPages={totalPages}
            totalItems={filteredRecords.length}
            onPageChange={setCurrentPage}
            aria-label="ინვოისების გვერდები"
          />
        )}
      </Card>
      {pdfRecord && (
        <div ref={pdfDocumentRef} className={styles.printDocument}>
          <PdfDocument
            organization={pdfRecord.invoice.title}
            invoiceNumber={pdfRecord.invoice.invoiceNumber}
            reportingDate={formatDate(pdfRecord.invoice.reportingDate)}
            sendingDate={formatDate(pdfRecord.invoice.sendingDate)}
            address={pdfRecord.invoice.issuerAddress}
            identificationNumber={pdfRecord.invoice.issuerIdentificationNumber}
            bankName={pdfRecord.invoice.bankName}
            bankCode={pdfRecord.invoice.bankCode}
            bankAccount={pdfRecord.invoice.bankAccount}
            companyName={pdfRecord.invoice.issuerName}
            reportingMonth={formatGeorgianMonthYear(
              pdfRecord.invoice.reportingMonth,
            )}
            serviceDescription={pdfRecord.invoice.reportingDescription}
            amount={pdfRecord.invoice.amount}
            amountInWords={pdfRecord.invoice.amountInWords}
            templateKey={pdfRecord.invoice.templateKey}
          />
        </div>
      )}

      {recordToDelete && (
        <ConfirmDelete
          itemName={`ინვოისი ${recordToDelete.invoice.invoiceNumber}`}
          onConfirm={() => removeRecord(recordToDelete)}
          onClose={() => setRecordToDelete(null)}
        />
      )}
    </main>
  );
}
