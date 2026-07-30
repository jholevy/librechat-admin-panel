/**
 * Server functions for token balance & quota management.
 *
 * Calls the LibreChat Admin API (/api/admin/balances, /api/admin/users/:id/balance)
 * for listing, crediting, and editing user balances. No direct DB access.
 */

import { z } from 'zod';
import { queryOptions } from '@tanstack/react-query';
import { REFILL_INTERVAL_UNITS } from 'librechat-data-provider';
import { createServerFn } from '@tanstack/react-start';
import type { RefillIntervalUnit } from 'librechat-data-provider';
import type * as t from '@/types';
import { apiFetch, extractApiError } from './utils/api';

// ── Constants ─────────────────────────────────────────────────────────

export const BALANCES_PAGE_SIZE = 25;

const SORT_FIELDS = ['tokenCredits', 'email', 'role', 'name', 'quotaEffectif'] as const;

// ── Server functions ─────────────────────────────────────────────────

export const getBalancesFn = createServerFn({ method: 'GET' })
  .inputValidator(
    z.object({
      role: z.string().optional(),
      q: z.string().optional(),
      groupId: z.string().optional(),
      sortBy: z.enum(SORT_FIELDS).optional(),
      order: z.enum(['asc', 'desc']).optional(),
      limit: z.number().optional(),
      offset: z.number().optional(),
    }),
  )
  .handler(async ({ data }): Promise<t.BalanceListResponse> => {
    const params = new URLSearchParams();
    if (data.role) params.set('role', data.role);
    if (data.q) params.set('q', data.q);
    if (data.groupId) params.set('groupId', data.groupId);
    if (data.sortBy) params.set('sortBy', data.sortBy);
    if (data.order) params.set('order', data.order);
    if (data.limit != null) params.set('limit', String(data.limit));
    if (data.offset != null) params.set('offset', String(data.offset));
    const qs = params.toString();
    const response = await apiFetch(`/api/admin/balances${qs ? `?${qs}` : ''}`);
    if (!response.ok) {
      await extractApiError(response, 'Failed to fetch balances');
    }
    const json = (await response.json()) as t.BalanceListResponse;
    return {
      users: json.users ?? [],
      total: json.total ?? 0,
      limit: json.limit ?? data.limit ?? BALANCES_PAGE_SIZE,
      offset: json.offset ?? data.offset ?? 0,
    };
  });

export const balancesQueryOptions = (params: t.BalanceQueryParams) =>
  queryOptions<t.BalanceListResponse>({
    queryKey: ['balances', params],
    queryFn: () => getBalancesFn({ data: params }),
    staleTime: 30_000,
  });

export const updateUserBalanceFn = createServerFn({ method: 'POST' })
  .inputValidator(
    z.object({
      userId: z.string().min(1),
      tokenCredits: z.number().optional(),
      autoRefillEnabled: z.boolean().optional(),
      refillAmount: z.number().optional(),
      refillIntervalValue: z.number().optional(),
      refillIntervalUnit: z.enum(REFILL_INTERVAL_UNITS).optional(),
    }),
  )
  .handler(
    async ({
      data,
    }: {
      data: {
        userId: string;
        tokenCredits?: number;
        autoRefillEnabled?: boolean;
        refillAmount?: number;
        refillIntervalValue?: number;
        refillIntervalUnit?: RefillIntervalUnit;
      };
    }): Promise<{ balance: { tokenCredits: number } }> => {
      const response = await apiFetch(
        `/api/admin/users/${encodeURIComponent(data.userId)}/balance`,
        {
          method: 'PUT',
          body: JSON.stringify({
            tokenCredits: data.tokenCredits,
            autoRefillEnabled: data.autoRefillEnabled,
            refillAmount: data.refillAmount,
            refillIntervalValue: data.refillIntervalValue,
            refillIntervalUnit: data.refillIntervalUnit,
          }),
        },
      );
      if (!response.ok) {
        await extractApiError(response, 'Failed to update balance');
      }
      return (await response.json()) as { balance: { tokenCredits: number } };
    },
  );

export const creditUserBalanceFn = createServerFn({ method: 'POST' })
  .inputValidator(
    z.object({
      userId: z.string().min(1),
      amount: z.number().positive(),
      note: z.string().optional(),
    }),
  )
  .handler(
    async ({
      data,
    }: {
      data: { userId: string; amount: number; note?: string };
    }): Promise<{ balance: { tokenCredits: number } }> => {
      const response = await apiFetch(
        `/api/admin/users/${encodeURIComponent(data.userId)}/balance/credit`,
        {
          method: 'POST',
          body: JSON.stringify({ amount: data.amount, note: data.note }),
        },
      );
      if (!response.ok) {
        await extractApiError(response, 'Failed to credit balance');
      }
      return (await response.json()) as { balance: { tokenCredits: number } };
    },
  );
