import React from 'react';

/**
 * Reusable White Card container with #EEE9F1 border and soft plum-tinted shadow.
 */
export default function Card({
  children,
  title,
  subtitle,
  action,
  className = '',
  bodyClassName = '',
  footer,
  ...props
}) {
  const hasHeader = Boolean(title || subtitle || action);
  const hasFooter = Boolean(footer);

  if (!hasHeader && !hasFooter && !bodyClassName) {
    const hasExplicitPadding = /\b(p|px|py)-/.test(className);
    const paddingClass = hasExplicitPadding ? '' : 'p-4 sm:p-6';

    return (
      <div
        className={`bg-white border border-[#EEE9F1] rounded-2xl shadow-[0_10px_30px_-10px_rgba(41,36,58,0.06),0_2px_6px_-1px_rgba(41,36,58,0.03)] overflow-hidden transition-all duration-200 ${paddingClass} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={`bg-white border border-[#EEE9F1] rounded-2xl shadow-[0_10px_30px_-10px_rgba(41,36,58,0.06),0_2px_6px_-1px_rgba(41,36,58,0.03)] overflow-hidden transition-all duration-200 ${className}`}
      {...props}
    >
      {hasHeader && (
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#EEE9F1] bg-[#FAF8FC] flex items-center justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="font-bold text-[#29243A] text-base tracking-tight">{title}</h3>}
            {subtitle && <p className="text-xs text-[#77717E] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      <div className={`p-4 sm:p-6 ${bodyClassName}`}>
        {children}
      </div>

      {hasFooter && (
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF8FC] border-t border-[#EEE9F1]">
          {footer}
        </div>
      )}
    </div>
  );
}
