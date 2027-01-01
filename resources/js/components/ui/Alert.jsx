import React from 'react';
import { AlertCircle, CheckCircle, Info, TriangleAlert, X } from 'lucide-react';

/**
 * Alert banner component styled for the RaabtaNow Light Theme.
 */
export default function Alert({
  children,
  title,
  variant = 'info', // 'info' | 'success' | 'warning' | 'danger' | 'burgundy'
  onClose,
  dismissible,
  className = '',
}) {
  const icons = {
    info: Info,
    success: CheckCircle,
    warning: TriangleAlert,
    danger: AlertCircle,
    burgundy: Info,
  };

  const Icon = icons[variant] || Info;

  const variantStyles = {
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    danger: 'bg-rose-50 border-rose-200 text-rose-900',
    burgundy: 'bg-[#F7F3FA] border-[#E2D4EE] text-[#29243A]',
  };

  const iconColor = {
    info: 'text-blue-600',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    danger: 'text-rose-600',
    burgundy: 'text-[#6B4E96]',
  }[variant] || 'text-blue-600';

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 p-4 border rounded-2xl shadow-[0_2px_8px_-2px_rgba(41,36,58,0.04)] ${variantStyles[variant] || variantStyles.info} ${className}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} />
      <div className="flex-1 min-w-0 text-sm">
        {title && <h5 className="font-bold mb-0.5">{title}</h5>}
        <div className="leading-relaxed">{children}</div>
      </div>
      {(onClose || dismissible) && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss alert"
          className="shrink-0 p-1.5 rounded-lg hover:bg-black/5 transition-colors focus:outline-none focus:ring-2 focus:ring-current cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
