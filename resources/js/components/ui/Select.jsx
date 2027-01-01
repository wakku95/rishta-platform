import React, { forwardRef } from 'react';
import { ChevronDown, AlertCircle } from 'lucide-react';

/**
 * Mobile-friendly Select dropdown component for the RaabtaNow Light Theme.
 */
const Select = forwardRef(function Select({
  label,
  id,
  name,
  options = [],
  placeholder = 'Select an option',
  error,
  helperText,
  className = '',
  required = false,
  ...props
}, ref) {
  const selectId = id || name;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-[14.5px] font-[580] text-[#51475D]"
        >
          {label}
          {required && <span className="text-rose-600 ml-1" aria-hidden="true">*</span>}
        </label>
      )}

      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          name={name}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
          className={`
            w-full appearance-none px-4 py-2.5 pr-10 min-h-[44px] text-[15px] font-medium text-[#29243A] bg-white
            border rounded-xl transition-all duration-150 cursor-pointer
            focus:outline-none focus:ring-3 focus:ring-[#F5C84C]/30 focus:border-[#E5B229]
            disabled:bg-[#F3EFF8] disabled:text-[#696276] disabled:border-[#E2DBE9] disabled:cursor-not-allowed
            ${error
              ? '!border-rose-500 !bg-rose-50/50 text-rose-900 focus:!ring-rose-500/20 focus:!border-rose-500'
              : 'border-[#D6CEE2] hover:border-[#BFB3D1]'}
            ${className}
          `}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {(options || []).map((opt) => (
            <option
              key={typeof opt === 'object' ? opt.value : opt}
              value={typeof opt === 'object' ? opt.value : opt}
            >
              {typeof opt === 'object' ? opt.label : opt}
            </option>
          ))}
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-[#51475D]">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {error && (
        <div
          id={`${selectId}-error`}
          role="alert"
          className="flex items-center gap-1.5 text-[13px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {!error && helperText && (
        <p id={`${selectId}-helper`} className="text-[13.5px] text-[#625B6E] font-[450] px-0.5">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default Select;
