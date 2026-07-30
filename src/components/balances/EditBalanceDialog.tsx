import { useState, useEffect } from 'react';
import { REFILL_INTERVAL_UNITS } from 'librechat-data-provider';
import type { RefillIntervalUnit } from 'librechat-data-provider';
import type * as t from '@/types';
import { FormDialog } from '@/components/shared';
import { updateUserBalanceFn } from '@/server';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { cn, notifySuccess, notifyError } from '@/utils';
import { useLocalize } from '@/hooks';

export function EditBalanceDialog({ user, onClose }: t.EditBalanceDialogProps) {
  const localize = useLocalize();
  const queryClient = useQueryClient();
  const [tokenCredits, setTokenCredits] = useState('');
  const [autoRefillEnabled, setAutoRefillEnabled] = useState(false);
  const [refillAmount, setRefillAmount] = useState('');
  const [refillIntervalValue, setRefillIntervalValue] = useState('30');
  const [refillIntervalUnit, setRefillIntervalUnit] = useState<RefillIntervalUnit>('days');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setTokenCredits(String(user.tokenCredits ?? ''));
    setAutoRefillEnabled(user.autoRefillEnabled ?? false);
    setRefillAmount(String(user.refillAmount ?? ''));
    setRefillIntervalValue('30');
    setRefillIntervalUnit('days');
    setError('');
  }, [user]);

  const mutation = useMutation({
    mutationFn: (input: {
      userId: string;
      tokenCredits: number;
      autoRefillEnabled: boolean;
      refillAmount: number;
      refillIntervalValue: number;
      refillIntervalUnit: RefillIntervalUnit;
    }) => updateUserBalanceFn({ data: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      notifySuccess(localize('com_balances_toast_updated', { name: user?.name ?? '' }));
      onClose();
    },
    onError: (err: Error) => notifyError(err.message),
  });

  const handleSubmit = () => {
    if (!user) return;
    const credits = Number(tokenCredits);
    const refill = Number(refillAmount);
    const intervalValue = Number(refillIntervalValue);
    if (!Number.isFinite(credits) || credits < 0) {
      setError(localize('com_balances_token_credits_invalid'));
      return;
    }
    if (autoRefillEnabled && (!Number.isFinite(refill) || refill < 0)) {
      setError(localize('com_balances_refill_amount_invalid'));
      return;
    }
    if (autoRefillEnabled && (!Number.isFinite(intervalValue) || intervalValue <= 0)) {
      setError(localize('com_balances_refill_interval_invalid'));
      return;
    }
    setError('');
    mutation.mutate({
      userId: user.id,
      tokenCredits: credits,
      autoRefillEnabled,
      refillAmount: autoRefillEnabled ? refill : 0,
      refillIntervalValue: autoRefillEnabled ? intervalValue : 30,
      refillIntervalUnit: autoRefillEnabled ? refillIntervalUnit : 'days',
    });
  };

  return (
    <FormDialog
      open={!!user}
      title={localize('com_balances_edit_title')}
      submitLabel={localize('com_ui_save')}
      saving={mutation.isPending}
      error={error}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {user && (
        <p className="text-sm text-(--cui-color-text-muted)">
          {localize('com_balances_edit_desc', { name: user.name })}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="edit-token-credits"
          className="text-sm font-medium text-(--cui-color-text-default)"
        >
          {localize('com_balances_token_credits')}
        </label>
        <input
          id="edit-token-credits"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          value={tokenCredits}
          onChange={(e) => setTokenCredits(e.target.value)}
          className="rounded-lg border border-(--cui-color-stroke-default) bg-(--cui-color-background-default) px-3 py-2 text-sm text-(--cui-color-text-default) placeholder:text-(--cui-color-text-disabled)"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor="edit-auto-refill"
          className="text-sm font-medium text-(--cui-color-text-default)"
        >
          {localize('com_balances_auto_refill')}
        </label>
        <input
          id="edit-auto-refill"
          type="checkbox"
          checked={autoRefillEnabled}
          onChange={(e) => setAutoRefillEnabled(e.target.checked)}
          className="h-4 w-4 cursor-pointer"
        />
      </div>

      <div
        className={cn(
          'flex flex-col gap-4 border-l-2 border-(--cui-color-stroke-default) pl-4',
          !autoRefillEnabled && 'pointer-events-none opacity-50',
        )}
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edit-refill-amount"
            className="text-sm font-medium text-(--cui-color-text-default)"
          >
            {localize('com_balances_refill_amount')}
          </label>
          <input
            id="edit-refill-amount"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={refillAmount}
            onChange={(e) => setRefillAmount(e.target.value)}
            className="rounded-lg border border-(--cui-color-stroke-default) bg-(--cui-color-background-default) px-3 py-2 text-sm text-(--cui-color-text-default) placeholder:text-(--cui-color-text-disabled)"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edit-refill-interval-value"
            className="text-sm font-medium text-(--cui-color-text-default)"
          >
            {localize('com_balances_refill_interval_value')}
          </label>
          <input
            id="edit-refill-interval-value"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={refillIntervalValue}
            onChange={(e) => setRefillIntervalValue(e.target.value)}
            className="rounded-lg border border-(--cui-color-stroke-default) bg-(--cui-color-background-default) px-3 py-2 text-sm text-(--cui-color-text-default) placeholder:text-(--cui-color-text-disabled)"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edit-refill-interval-unit"
            className="text-sm font-medium text-(--cui-color-text-default)"
          >
            {localize('com_balances_refill_interval')}
          </label>
          <select
            id="edit-refill-interval-unit"
            value={refillIntervalUnit}
            onChange={(e) => setRefillIntervalUnit(e.target.value as RefillIntervalUnit)}
            className="rounded-lg border border-(--cui-color-stroke-default) bg-(--cui-color-background-default) px-3 py-2 text-sm text-(--cui-color-text-default)"
          >
            {REFILL_INTERVAL_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {localize(`com_balances_unit_${unit}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </FormDialog>
  );
}
