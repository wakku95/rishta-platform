import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Mobile-optimized accessible Modal dialog portaled directly to document.body.
 * Escapes all parent stacking contexts (isolate, overflow-hidden, backdrop-blur, transform)
 * so it stays pinned to the viewport above Navbar, sections, and floating widgets.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth,
  size, // 'sm' | 'md' | 'lg' | 'xl'
  footer,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const sizeToMaxWidth = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-xl',
    xl: 'max-w-2xl',
  };

  const resolvedMaxWidth = maxWidth || sizeToMaxWidth[size] || 'max-w-lg';

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto overscroll-contain">
      {/* Soft Plum-Charcoal Backdrop */}
      <div
        className="fixed inset-0 bg-[#29243A]/50 backdrop-blur-[3px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        className={`relative my-auto w-full ${resolvedMaxWidth} max-h-[88dvh] sm:max-h-[90dvh] flex flex-col bg-white rounded-2xl sm:rounded-3xl shadow-[0_24px_54px_-12px_rgba(41,36,58,0.26)] border border-[#EEE9F1] z-10 overflow-hidden mx-auto animate-in fade-in zoom-in-95 duration-150`}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-4 border-b border-[#E5DEED] bg-[#F7F3FA] flex items-start sm:items-center justify-between gap-3">
          <div className="flex-1 min-w-0 pr-1">
            {title && (
              <h3 id="modal-title" className="text-[17px] sm:text-[19px] font-bold text-[#29243A] tracking-tight leading-snug">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[13.5px] font-medium text-[#514B5D] mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 w-9 h-9 rounded-xl bg-white hover:bg-[#E9DFF2] border border-[#DBD1E8] text-[#51475D] hover:text-[#29243A] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 text-[#29243A]">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-3.5 bg-[#FAF8FC] border-t border-[#EEE9F1] flex flex-wrap items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
