import React, { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * Textarea component with clean white surface, clear borders, and character counter.
 */
const Textarea = forwardRef(function Textarea({
  label,
  id,
  name,
  rows = 4,
  error,
  helperText,
  className = '',
  required = false,
  maxLength,
  value,
  ...props
}, ref) {
  const textareaId = id || name;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-[14.5px] font-[580] text-[#51475D]"
          >
            {label}
            {required && <span className="text-rose-600 ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        {maxLength && (
          <span className="text-xs font-medium text-[#777080]">
            {typeof value === 'string' ? value.length : 0} / {maxLength}
          </span>
        )}
      </div>

      <textarea
        ref={ref}
        id={textareaId}
        name={name}
        rows={rows}
        maxLength={maxLength}
        required={required}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
        className={`
          w-full px-4 py-2.5 text-[15px] font-medium text-[#29243A] bg-white
          border rounded-xl transition-all duration-150 resize-y
          placeholder:text-[#898294] placeholder:font-normal
          focus:outline-none focus:ring-3 focus:ring-[#F5C84C]/30 focus:border-[#E5B229]
          disabled:bg-[#F3EFF8] disabled:text-[#696276] disabled:border-[#E2DBE9] disabled:cursor-not-allowed
          ${error
            ? '!border-rose-500 !bg-rose-50/50 text-rose-900 focus:!ring-rose-500/20 focus:!border-rose-500'
            : 'border-[#D6CEE2] hover:border-[#BFB3D1]'}
          ${className}
        `}
        {...props}
      />

      {error && (
        <div
          id={`${textareaId}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {!error && helperText && (
        <p id={`${textareaId}-helper`} className="text-[13.5px] text-[#625B6E] font-[450] px-0.5">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default Textarea;
