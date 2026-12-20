import { useQuery } from '@tanstack/react-query';
import api from '../api/client';

const DEFAULT_PRICING = {
  fee: 1000,
  original_fee: 2500,
  has_discount: true,
  currency: 'PKR',
};

export function formatPkrAmount(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '1,000';
  return Math.round(num).toLocaleString('en-US');
}

export function useUnlockPricing(overrideFee = null, overrideOriginalFee = null) {
  const { data } = useQuery({
    queryKey: ['public_pricing'],
    queryFn: async () => {
      const res = await api.get('/public/pricing');
      return res.data?.data || DEFAULT_PRICING;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
  });

  const fee = Number(overrideFee ?? data?.fee ?? DEFAULT_PRICING.fee);
  const originalFee = Number(overrideOriginalFee ?? data?.original_fee ?? DEFAULT_PRICING.original_fee);
  const hasDiscount = originalFee > fee;
  const currency = data?.currency || DEFAULT_PRICING.currency;
  const feeFormatted = formatPkrAmount(fee);
  const originalFeeFormatted = formatPkrAmount(originalFee);

  return {
    fee,
    originalFee,
    hasDiscount,
    currency,
    feeFormatted,
    originalFeeFormatted,
    feeLabel: `Rs. ${feeFormatted}`,
    originalFeeLabel: `Rs. ${originalFeeFormatted}`,
    feeWithCurrency: `Rs. ${feeFormatted} ${currency}`,
  };
}
