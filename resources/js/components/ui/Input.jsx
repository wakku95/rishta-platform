import React, { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * Mobile-first Input component with crisp white surface, clear borders, and warm yellow focus ring.
 */
const Input = forwardRef(function Input({
  label,
  id,
  name,
  type = 'text',
  error,
  helperText,
  className = '',
  required = false,
  ...props
}, ref) {
  const inputId = id || name;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-[14.5px] font-[580] text-[#51475D]"
        >
          {label}
          {required && <span className="text-rose-600 ml-1" aria-hidden="true">*</span>}
        </label>
      )}

      <div className="relative rounded-xl">
        <input
          ref={ref}
          id={inputId}
          name={name}
          type={type}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          className={`
            w-full px-4 py-2.5 min-h-[44px] text-[15px] font-medium text-[#29243A] bg-white
            border rounded-xl transition-all duration-150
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
      </div>

      {error && (
        <div
          id={`${inputId}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {helperText && !error && (
        <p id={`${inputId}-helper`} className="text-[13.5px] text-[#625B6E] font-[450]">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default Input;
