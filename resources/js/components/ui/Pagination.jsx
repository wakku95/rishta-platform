import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';

/**
 * Responsive Pagination component supporting both lastPage and totalPages props.
 */
export default function Pagination({
  currentPage = 1,
  lastPage,
  totalPages,
  total = 0,
  onPageChange,
  className = '',
}) {
  const finalLastPage = lastPage ?? totalPages ?? 1;
  if (finalLastPage <= 1) return null;

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 py-4 ${className}`}>
      <p className="text-sm font-medium text-[#625B6E]">
        Page <span className="font-bold text-[#29243A]">{currentPage}</span> of{' '}
        <span className="font-bold text-[#29243A]">{finalLastPage}</span>
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          icon={ChevronLeft}
        >
          Previous
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={currentPage >= finalLastPage}
          onClick={() => onPageChange(currentPage + 1)}
          icon={ChevronRight}
          iconPosition="right"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
