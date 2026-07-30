import { useState, useEffect } from 'react';
import type * as t from '@/types';
import { FormDialog } from '@/components/shared';
import { creditUserBalanceFn } from '@/server';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { useLocalize } from '@/hooks';
import { notifySuccess, notifyError } from '@/utils';

export function CreditBalanceDialog({ user, onClose }: t.CreditBalanceDialogProps) {
  const localize = useLocalize();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setAmount('');
      setNote('');
      setError('');
    }
  }, [user]);

  const mutation = useMutation({
    mutationFn: (input: { userId: string; amount: number; note?: string }) =>
      creditUserBalanceFn({ data: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      notifySuccess(
        localize('com_balances_toast_credited', { name: user?.name ?? '', amount: Number(amount) }),
      );
      onClose();
    },
    onError: (err: Error) => notifyError(err.message),
  });

  const parsedAmount = Number(amount);
  const valid = amount !== '' && Number.isFinite(parsedAmount) && parsedAmount > 0;

  const handleSubmit = () => {
    if (!user || !valid) {
      setError(localize('com_balances_amount_required'));
      return;
    }
    setError('');
    mutation.mutate({
      userId: user.id,
      amount: parsedAmount,
      note: note.trim() || undefined,
    });
  };

  return (
    <FormDialog
      open={!!user}
      title={localize('com_balances_credit_title')}
      submitLabel={localize('com_balances_credit')}
      submitDisabled={!valid}
      saving={mutation.isPending}
      error={error}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      {user && (
        <p className="text-sm text-(--cui-color-text-muted)">
          {localize('com_balances_credit_desc', { name: user.name })}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="credit-amount"
          className="text-sm font-medium text-(--cui-color-text-default)"
        >
          {localize('com_balances_amount')}
        </label>
        <input
          id="credit-amount"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={localize('com_balances_amount_placeholder')}
          autoFocus
          className="rounded-lg border border-(--cui-color-stroke-default) bg-(--cui-color-background-default) px-3 py-2 text-sm text-(--cui-color-text-default) placeholder:text-(--cui-color-text-disabled)"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="credit-note"
          className="text-sm font-medium text-(--cui-color-text-default)"
        >
          {localize('com_balances_note')}
        </label>
        <input
          id="credit-note"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={localize('com_balances_note_placeholder')}
          className="rounded-lg border border-(--cui-color-stroke-default) bg-(--cui-color-background-default) px-3 py-2 text-sm text-(--cui-color-text-default) placeholder:text-(--cui-color-text-disabled)"
        />
      </div>
    </FormDialog>
  );
}
