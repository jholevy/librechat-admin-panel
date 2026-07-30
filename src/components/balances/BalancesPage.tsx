import { useState } from 'react';
import { Icon } from '@clickhouse/click-ui';
import { SystemRoles } from 'librechat-data-provider';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import type * as t from '@/types';
import { BALANCES_PAGE_SIZE, balancesQueryOptions } from '@/server/balances';
import { allGroupsQueryOptions } from '@/server/groups';
import {
  Avatar,
  EmptyState,
  LoadingState,
  Pagination,
  SearchInput,
} from '@/components/shared';
import { useCapabilities, useLocalize } from '@/hooks';
import { cn } from '@/utils';
import { SystemCapabilities } from '@/constants';
import { CreditBalanceDialog } from './CreditBalanceDialog';
import { EditBalanceDialog } from './EditBalanceDialog';

const ROLE_OPTIONS: t.BalanceRoleFilter[] = ['all', 'ADMIN', 'USER'];

function formatTokens(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString();
}

function sortIconName(field: t.BalanceSortField, active: t.BalanceSortField, order: t.SortOrder) {
  if (field !== active) return 'sort';
  return order === 'asc' ? 'arrow-up' : 'arrow-down';
}

export function BalancesPage() {
  const localize = useLocalize();
  const { hasCapability } = useCapabilities();
  const canManage = hasCapability(SystemCapabilities.MANAGE_USERS);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchTimer, setSearchTimer] = useState<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const [roleFilter, setRoleFilter] = useState<t.BalanceRoleFilter>('all');
  const [groupId, setGroupId] = useState('');
  const [sortBy, setSortBy] = useState<t.BalanceSortField>('tokenCredits');
  const [order, setOrder] = useState<t.SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [creditTarget, setCreditTarget] = useState<t.AdminBalanceListItem | null>(null);
  const [editTarget, setEditTarget] = useState<t.AdminBalanceListItem | null>(null);

  const { data: allGroups = [] } = useQuery(allGroupsQueryOptions);

  const params: t.BalanceQueryParams = {
    q: debouncedSearch || undefined,
    role: roleFilter !== 'all' ? roleFilter : undefined,
    groupId: groupId || undefined,
    sortBy,
    order,
    limit: BALANCES_PAGE_SIZE,
    offset: (page - 1) * BALANCES_PAGE_SIZE,
  };

  const { data, isLoading, isFetching } = useQuery({
    ...balancesQueryOptions(params),
    placeholderData: keepPreviousData,
  });

  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / BALANCES_PAGE_SIZE));

  const resetPage = () => setPage(1);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout(searchTimer);
    setSearchTimer(
      setTimeout(() => {
        setDebouncedSearch(value);
        resetPage();
      }, 300),
    );
  };

  const handleSort = (field: t.BalanceSortField) => {
    if (field === sortBy) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };

  if (isLoading && !data) {
    return <LoadingState />;
  }

  return (
    <div
      role="region"
      aria-label={localize('com_balances_title')}
      className="flex flex-1 flex-col gap-6 overflow-auto p-6"
    >
      <section aria-label={localize('com_balances_list')}>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder={localize('com_balances_search')}
            className="relative min-w-60 flex-1"
          />

          <div className="select-field-a11y">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as t.BalanceRoleFilter);
                resetPage();
              }}
              aria-label={localize('com_balances_col_role')}
              className="rounded-md border border-(--cui-color-stroke-default) bg-transparent px-3 py-1.5 text-sm text-(--cui-color-text-default)"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role === 'all' ? localize('com_ui_all') : role}
                </option>
              ))}
            </select>
          </div>

          <div className="select-field-a11y">
            <select
              value={groupId}
              onChange={(e) => {
                setGroupId(e.target.value);
                resetPage();
              }}
              aria-label={localize('com_balances_col_groups')}
              className="rounded-md border border-(--cui-color-stroke-default) bg-transparent px-3 py-1.5 text-sm text-(--cui-color-text-default)"
            >
              <option value="">{localize('com_balances_group_all')}</option>
              {allGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className={cn(
            'overflow-x-auto rounded-lg border border-(--cui-color-stroke-default)',
            isFetching && 'opacity-60 transition-opacity',
          )}
        >
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-(--cui-color-stroke-default) bg-(--cui-color-background-muted)">
                <SortableTh
                  field="name"
                  activeField={sortBy}
                  order={order}
                  onSort={handleSort}
                  label={localize('com_balances_col_user')}
                />
                <SortableTh
                  field="role"
                  activeField={sortBy}
                  order={order}
                  onSort={handleSort}
                  label={localize('com_balances_col_role')}
                />
                <th
                  scope="col"
                  className="px-4 py-2.5 font-medium text-(--cui-color-text-muted)"
                >
                  {localize('com_balances_col_groups')}
                </th>
                <SortableTh
                  field="tokenCredits"
                  activeField={sortBy}
                  order={order}
                  onSort={handleSort}
                  label={localize('com_balances_col_balance')}
                  align="right"
                />
                <SortableTh
                  field="quotaEffectif"
                  activeField={sortBy}
                  order={order}
                  onSort={handleSort}
                  label={localize('com_balances_col_quota')}
                  align="right"
                />
                <th
                  scope="col"
                  className="px-4 py-2.5 font-medium text-(--cui-color-text-muted)"
                >
                  {localize('com_balances_col_refill')}
                </th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">{localize('com_ui_actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, i) => (
                <BalanceRow
                  key={user.id}
                  user={user}
                  isLast={i === users.length - 1}
                  canManage={canManage}
                  onCredit={() => setCreditTarget(user)}
                  onEdit={() => setEditTarget(user)}
                />
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <EmptyState message={localize('com_balances_empty')} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <p className="text-xs text-(--cui-color-text-muted)">
            {localize('com_users_showing')} {users.length} {localize('com_ui_of')} {total}
          </p>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </section>

      <CreditBalanceDialog user={creditTarget} onClose={() => setCreditTarget(null)} />
      <EditBalanceDialog user={editTarget} onClose={() => setEditTarget(null)} />
    </div>
  );
}

function SortableTh({
  field,
  activeField,
  order,
  onSort,
  label,
  align = 'left',
}: {
  field: t.BalanceSortField;
  activeField: t.BalanceSortField;
  order: t.SortOrder;
  onSort: (field: t.BalanceSortField) => void;
  label: string;
  align?: 'left' | 'right';
}) {
  const localize = useLocalize();
  const active = field === activeField;
  return (
    <th scope="col" className="px-4 py-2.5 font-medium">
      <button
        type="button"
        onClick={() => onSort(field)}
        aria-label={localize('com_balances_sort', { field: label })}
        className={cn(
          'inline-flex items-center gap-1 text-(--cui-color-text-muted) transition-colors hover:text-(--cui-color-text-default)',
          active && 'text-(--cui-color-text-default)',
          align === 'right' && 'flex-row-reverse',
        )}
      >
        {label}
        <span aria-hidden="true">
          <Icon name={sortIconName(field, activeField, order)} size="xs" />
        </span>
      </button>
    </th>
  );
}

function BalanceRow({ user, isLast, canManage, onCredit, onEdit }: t.BalanceRowProps) {
  const localize = useLocalize();
  const isAdmin = user.role === SystemRoles.ADMIN;

  return (
    <tr
      className={cn(
        'bg-(--cui-color-background-panel) transition-colors hover:bg-(--cui-color-background-hover)',
        !isLast && 'border-b border-(--cui-color-stroke-default)',
      )}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar name={user.name} />
          <div className="flex flex-col">
            <span className="font-medium text-(--cui-color-text-default)">{user.name}</span>
            <span className="text-xs text-(--cui-color-text-muted)">{user.email}</span>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <span
          className={cn(
            'inline-block rounded-full px-2 py-0.5 text-xs font-medium',
            isAdmin
              ? 'badge-admin'
              : 'bg-(--cui-color-background-secondary) text-(--cui-color-text-muted)',
          )}
        >
          {user.role}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {user.groups.map((g) => (
            <span
              key={g.id}
              className="badge-group inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
              title={localize('com_balances_group_quota_tip', {
                name: g.name,
                quota: formatTokens(g.tokenQuota),
              })}
            >
              <span aria-hidden="true">
                <Icon name="users" size="xs" />
              </span>
              {g.name}
              {g.tokenQuota > 0 && (
                <span className="opacity-75">+{formatTokens(g.tokenQuota)}</span>
              )}
            </span>
          ))}
          {user.groups.length === 0 && (
            <span className="text-xs text-(--cui-color-text-disabled)">—</span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-right font-medium text-(--cui-color-text-default)">
        {formatTokens(user.tokenCredits)}
      </td>
      <td className="px-4 py-3 text-right text-(--cui-color-text-default)">
        {formatTokens(user.quotaEffectif)}
      </td>
      <td className="px-4 py-3">
        {user.autoRefillEnabled ? (
          <span className="inline-flex items-center gap-1 text-xs text-(--cui-color-text-muted)">
            <span aria-hidden="true">
              <Icon name="refresh" size="xs" />
            </span>
            {formatTokens(user.refillAmount)}
          </span>
        ) : (
          <span className="text-xs text-(--cui-color-text-disabled)">
            {localize('com_ui_disabled')}
          </span>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCredit}
            disabled={!canManage}
            aria-disabled={!canManage || undefined}
            title={
              !canManage
                ? localize('com_cap_no_permission', { cap: SystemCapabilities.MANAGE_USERS })
                : undefined
            }
            className="flex items-center gap-1 rounded-md border border-(--cui-color-stroke-default) px-2 py-1 text-xs text-(--cui-color-text-default) transition-colors hover:bg-(--cui-color-background-hover) disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true">
              <Icon name="plus" size="xs" />
            </span>
            {localize('com_balances_credit')}
          </button>
          <button
            type="button"
            onClick={onEdit}
            disabled={!canManage}
            aria-disabled={!canManage || undefined}
            title={
              !canManage
                ? localize('com_cap_no_permission', { cap: SystemCapabilities.MANAGE_USERS })
                : undefined
            }
            className="flex items-center gap-1 rounded-md border border-(--cui-color-stroke-default) px-2 py-1 text-xs text-(--cui-color-text-default) transition-colors hover:bg-(--cui-color-background-hover) disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true">
              <Icon name="pencil" size="xs" />
            </span>
            {localize('com_balances_edit')}
          </button>
        </div>
      </td>
    </tr>
  );
}
