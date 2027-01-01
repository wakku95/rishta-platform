import React from 'react';
import { Inbox } from 'lucide-react';
import Button from './Button';

/**
 * EmptyState component with soft lavender accent icon and clear CTA.
 */
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No items found',
  description = 'There are currently no records to display.',
  action,
  actionText,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center p-8 sm:p-10 text-center bg-white border border-dashed border-[#DDD4E6] rounded-2xl shadow-xs ${className}`}>
      <div className="w-14 h-14 rounded-2xl bg-[#F7F3FA] border border-[#E9DFF2] flex items-center justify-center text-[#6B4E96] mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h4 className="text-base font-bold text-[#29243A] mb-1.5">{title}</h4>
      <p className="text-sm text-[#77717E] max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {action ? (
        action
      ) : actionText && onAction ? (
        <Button variant="primary" onClick={onAction}>
          {actionText}
        </Button>
      ) : null}
    </div>
  );
}
