import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Accessible Button component styled for the RaabtaNow Premium Light Theme.
 * Primary yellow (#F5C84C) pairs with #29243A dark text for 9.7:1 WCAG AAA contrast.
 */
export default function Button({
  children,
  type = 'button',
  variant = 'primary', // 'primary' | 'secondary' | 'gold' | 'danger' | 'success' | 'ghost' | 'outline'
  size = 'md',        // 'sm' | 'md' | 'lg'
  isLoading = false,
  loading = false,
  disabled = false,
  className = '',
  icon: Icon = null,
  iconPosition = 'left',
  ...props
}) {
  const isButtonLoading = isLoading || loading;
  const isDisabled = disabled || isButtonLoading;

  const baseStyles =
    'inline-flex items-center justify-center font-[620] rounded-xl transition-all duration-150 select-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-[#F5C84C]';

  const sizeStyles = {
    sm: 'text-[13.5px] px-3.5 py-1.5 min-h-[38px] gap-1.5',
    md: 'text-[14.5px] sm:text-[15px] px-5 py-2.5 min-h-[44px] gap-2',
    lg: 'text-[15.5px] sm:text-base px-6 py-3 min-h-[48px] gap-2.5',
  };

  const variantStyles = {
    // Primary: Warm Yellow (#F5C84C) with deep charcoal-purple (#29243A) text
    primary: 'gradient-btn font-[650]',
    // Secondary: Crisp White surface with defined lavender-grey border
    secondary:
      'bg-white text-[#29243A] font-[600] hover:bg-[#F7F3FA] active:bg-[#EFE8F6] border border-[#DBD3E6] hover:border-[#C5B8D8] shadow-[0_2px_8px_-2px_rgba(41,36,58,0.06)]',
    // Gold: Soft warm gold accent button
    gold:
      'bg-[#F5C84C] hover:bg-[#EAB935] text-[#29243A] font-[650] border border-[#E2B12C] shadow-xs',
    // Success: Emerald green with crisp white text
    success:
      'bg-emerald-600 text-white font-[620] hover:bg-emerald-700 active:bg-emerald-800 border border-emerald-700/30 shadow-xs',
    // Danger: Rose red with crisp white text
    danger:
      'bg-rose-600 text-white font-[620] hover:bg-rose-700 active:bg-rose-800 border border-rose-700/30 shadow-xs',
    // Outline: Transparent with refined lavender border
    outline:
      'bg-transparent text-[#29243A] font-[600] hover:bg-[#F7F3FA] border border-[#D4CAE2] hover:border-[#BEB0D2]',
    // Ghost: Clean readable text button
    ghost:
      'bg-transparent text-[#514B5D] font-[600] hover:text-[#29243A] hover:bg-[#F7F3FA] border border-transparent',
  };

  const keepWhite = variant === 'danger' || variant === 'success';

  const disabledStyles =
    'cursor-not-allowed !bg-[#F2EDF7] !text-[#696276] !border-[#DFD8E8] !shadow-none pointer-events-none';

  return (
    <button
      type={type}
      disabled={isDisabled}
      data-keep-white={keepWhite && !isDisabled ? 'true' : undefined}
      className={`
        ${baseStyles}
        ${sizeStyles[size] || sizeStyles.md}
        ${variantStyles[variant] || variantStyles.primary}
        ${isDisabled ? disabledStyles : 'active:scale-[0.98]'}
        ${className}
      `}
      {...props}
    >
      {isButtonLoading && <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />}
      {!isButtonLoading && Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" />}
      <span className="truncate">{children}</span>
      {!isButtonLoading && Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" />}
    </button>
  );
}
