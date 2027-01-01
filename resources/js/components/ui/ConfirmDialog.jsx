import React from 'react';
import Modal from './Modal';
import Button from './Button';
import { TriangleAlert } from 'lucide-react';

/**
 * Reusable Confirmation Dialog for destructive or sensitive actions.
 */
export default function ConfirmDialog({
  isOpen,
  open,
  onClose,
  onCancel,
  onConfirm,
  title = 'Are you sure?',
  description,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant,
  confirmVariant = 'danger',
  isLoading,
  loading = false,
  icon: CustomIcon,
}) {
  const isModalOpen = isOpen ?? open ?? false;
  const handleClose = onClose ?? onCancel ?? (() => {});
  const modalDescription = description ?? message ?? 'This action cannot be undone.';
  const modalVariant = variant ?? confirmVariant ?? 'danger';
  const isActionLoading = isLoading ?? loading ?? false;
  const IconComponent = CustomIcon || TriangleAlert;

  const iconStyles = {
    danger: 'bg-rose-50 text-rose-600 border border-rose-200',
    primary: 'bg-[#FEF7E0] text-[#8A6508] border border-[#F5C84C]/60',
    info: 'bg-blue-50 text-blue-600 border border-blue-200',
  }[modalVariant] || 'bg-[#F7F3FA] text-[#6B4E96] border border-[#E9DFF2]';

  return (
    <Modal
      isOpen={isModalOpen}
      onClose={handleClose}
      maxWidth="max-w-md"
      title={title}
      footer={
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleClose}
            disabled={isActionLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant={modalVariant === 'danger' ? 'danger' : 'primary'}
            size="sm"
            onClick={onConfirm}
            isLoading={isActionLoading}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div className={`p-2.5 rounded-xl shrink-0 ${iconStyles}`}>
          <IconComponent className="w-5 h-5" />
        </div>
        <div className="text-sm text-[#4B445A] leading-relaxed pt-0.5">
          {modalDescription}
        </div>
      </div>
    </Modal>
  );
}
