import React from 'react';

/**
 * Status and tag Badge component styled for the RaabtaNow Light Theme.
 */
export default function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  icon: Icon = null,
  ...props
}) {
  const sizeStyles = {
    sm: 'text-xs px-2.5 py-0.5 font-semibold gap-1',
    md: 'text-[13px] px-3 py-1 font-semibold gap-1.5',
  };

  const variantStyles = {
    default: 'bg-[#F7F3FA] text-[#30283D] border border-[#DFD7E9]',
    neutral: 'bg-[#F7F3FA] text-[#30283D] border border-[#DFD7E9]',
    secondary: 'bg-[#F7F3FA] text-[#30283D] border border-[#DFD7E9]',
    burgundy: 'bg-[#E9DFF2] text-[#29243A] border border-[#D4C5E4]',
    magenta: 'bg-[#E9DFF2] text-[#29243A] border border-[#D4C5E4]',
    purple: 'bg-[#F2ECF9] text-[#4C2E83] border border-[#D8C8EA]',
    cyan: 'bg-[#EFF9FA] text-[#0E7490] border border-[#A5E8F0]',
    info: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]',
    gold: 'bg-[#FEF7E0] text-[#785100] border border-[#F0D170]',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border border-rose-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full ${sizeStyles[size] || sizeStyles.md} ${variantStyles[variant] || variantStyles.default} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      <span>{children}</span>
    </span>
  );
}
