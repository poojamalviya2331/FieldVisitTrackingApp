import { ChevronLeft, ChevronRight } from "lucide-react";
import { CustomDropdown } from "./CustomDropdown";

interface PaginationProps {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  insidePanel?: boolean;
}

/** Shared pagination bar matching the employee pages' enhanced-pagination control. */
export const Pagination = ({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20],
  insidePanel = false,
}: PaginationProps) => {
  if (totalItems === 0) return null;
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const activePage = Math.min(page, pageCount);
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <div
      className="enhanced-pagination"
      style={insidePanel ? { padding: "12px 20px", borderTop: "1px solid #edf1ed" } : undefined}
    >
      <label>
        Rows per page
        <CustomDropdown
          ariaLabel="Rows per page"
          value={String(pageSize)}
          options={pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }))}
          onChange={(value) => {
            onPageSizeChange(Number(value));
            onPageChange(1);
          }}
        />
      </label>
      <div className="enhanced-pagination-controls">
        <button
          type="button"
          disabled={activePage === 1}
          onClick={() => onPageChange(Math.max(1, activePage - 1))}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            className={pageNum === activePage ? "active" : undefined}
            onClick={() => onPageChange(pageNum)}
          >
            {pageNum}
          </button>
        ))}
        <button
          type="button"
          disabled={activePage === pageCount}
          onClick={() => onPageChange(Math.min(pageCount, activePage + 1))}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
