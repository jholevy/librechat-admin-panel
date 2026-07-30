import type { RefillIntervalUnit } from 'librechat-data-provider';

/** Compact group reference returned within a balance list item. */
export interface BalanceGroupRef {
  id: string;
  name: string;
  /** Additive bonus token quota granted to each member of the group. */
  tokenQuota: number;
}

/** A user row as returned by `GET /api/admin/balances`. */
export interface AdminBalanceListItem {
  id: string;
  name: string;
  email: string;
  role: string;
  groups: BalanceGroupRef[];
  tokenCredits: number;
  /** Effective token quota (personal credits + summed group quotas). */
  quotaEffectif: number;
  autoRefillEnabled: boolean;
  refillAmount: number;
}

export type BalanceSortField = 'tokenCredits' | 'email' | 'role' | 'name' | 'quotaEffectif';
export type SortOrder = 'asc' | 'desc';
export type BalanceRoleFilter = 'all' | 'ADMIN' | 'USER';

export interface BalanceQueryParams {
  role?: string;
  q?: string;
  groupId?: string;
  sortBy?: BalanceSortField;
  order?: SortOrder;
  limit: number;
  offset: number;
}

export interface BalanceListResponse {
  users: AdminBalanceListItem[];
  total: number;
  limit: number;
  offset: number;
}

/** Mutable balance fields edited via the "Edit quota" dialog. */
export interface EditBalanceFields {
  tokenCredits: number;
  autoRefillEnabled: boolean;
  refillAmount: number;
  refillIntervalValue: number;
  refillIntervalUnit: RefillIntervalUnit;
}

export interface CreditBalanceDialogProps {
  user: AdminBalanceListItem | null;
  onClose: () => void;
}

export interface EditBalanceDialogProps {
  user: AdminBalanceListItem | null;
  onClose: () => void;
}

export interface BalanceRowProps {
  user: AdminBalanceListItem;
  isLast: boolean;
  canManage: boolean;
  onCredit: () => void;
  onEdit: () => void;
}
