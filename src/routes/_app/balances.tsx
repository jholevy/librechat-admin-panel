import { createFileRoute } from '@tanstack/react-router';
import { BalancesPage } from '@/components/balances';

export const Route = createFileRoute('/_app/balances')({
  component: BalancesRoute,
});

function BalancesRoute() {
  return <BalancesPage />;
}
