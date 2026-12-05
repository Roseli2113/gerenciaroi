type DashboardSale = {
  created_at: string;
  amount: number | string;
  status: string;
  platform: string;
  raw_data?: { product?: { type?: unknown; price?: number | string } } | null;
};

type PlatformFee = {
  platform: string;
  fee_per_sale: number | string;
  fee_per_orderbump: number | string | null;
};

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const approved = (sale: DashboardSale) => sale.status === 'approved' || sale.status === 'paid';
const realSale = (sale: DashboardSale) => Number(sale.amount) > 0;
const productType = (sale: DashboardSale) => String(sale.raw_data?.product?.type ?? '').toLowerCase();

// Same fee and revenue rules used by useSales on the app Dashboard.
export function netSaleAmount(sale: DashboardSale, fees: PlatformFee[]) {
  const fee = fees.find(item => item.platform.trim().toLowerCase() === sale.platform?.trim().toLowerCase());
  const product = sale.raw_data?.product ?? {};
  const isBump = String(product.type ?? '').toLowerCase() === 'bump';
  let amount = Number(fee?.fee_per_sale ?? 0);
  if (isBump) {
    amount = Number(fee?.fee_per_orderbump ?? 0);
    if (Number(sale.amount) > Number(product.price ?? 0)) amount += Number(fee?.fee_per_sale ?? 0);
  }
  return Math.max(0, Number(sale.amount) - amount);
}

// Same infinite goal sequence used by RevenueProgressBar.
export function nextRevenueGoal(revenue: number): number {
  const bases = [1000, 10000, 50000, 100000, 500000, 1000000];
  let multiplier = 1;
  while (true) {
    for (const base of bases) {
      const goal = base * multiplier;
      if (revenue < goal) return goal;
    }
    multiplier *= 10;
  }
}

export function dashboardPeriodWithinLimit(since: string, until: string) {
  return (Date.parse(until) - Date.parse(since)) / 86400000 < 93;
}

export function dashboardSummary(
  allSales: DashboardSale[],
  fees: PlatformFee[],
  rawSpend: number,
  taxRate: number,
  since: string,
  until: string,
  from: string,
  to: string,
) {
  const periodSales = allSales.filter(sale => realSale(sale) && sale.created_at >= from && sale.created_at <= to);
  const approvedSales = periodSales.filter(approved);
  const net = (sale: DashboardSale) => netSaleAmount(sale, fees);
  const faturamento = approvedSales.reduce((sum, sale) => sum + net(sale), 0);
  const gastos = rawSpend * (1 + taxRate);
  const lucro = faturamento - gastos;
  const vendas = approvedSales.length;
  const frontSales = approvedSales.filter(sale => !['bump', 'upsell'].includes(productType(sale)));
  const bumpSales = approvedSales.filter(sale => productType(sale) === 'bump');
  const upsellSales = approvedSales.filter(sale => productType(sale) === 'upsell');
  const pending = periodSales.filter(sale => sale.status === 'pending');
  const refunds = periodSales.filter(sale => sale.status === 'refunded' || sale.status === 'chargedback');
  const faturadoAcumulado = allSales.filter(sale => realSale(sale) && approved(sale)).reduce((sum, sale) => sum + net(sale), 0);

  return {
    faturamento: money(faturamento),
    gastos: money(gastos),
    lucro: money(lucro),
    roi: gastos > 0 ? faturamento / gastos : null,
    cpa_medio: vendas > 0 ? gastos / vendas : 0,
    vendas,
    ticket_medio: vendas > 0 ? faturamento / vendas : 0,
    margem: faturamento > 0 ? (lucro / faturamento) * 100 : 0,
    taxa_aprovacao: periodSales.length > 0 ? (vendas / periodSales.length) * 100 : 0,
    vendas_pendentes: money(pending.reduce((sum, sale) => sum + Number(sale.amount), 0)),
    reembolsos: money(refunds.reduce((sum, sale) => sum + Number(sale.amount), 0)),
    faturado_acumulado: money(faturadoAcumulado),
    meta_acumulado: nextRevenueGoal(faturadoAcumulado),
    vendas_front: frontSales.length,
    vendas_order_bump: bumpSales.length,
    vendas_upsell: upsellSales.length,
    receita_order_bump_upsell: money([...bumpSales, ...upsellSales].reduce((sum, sale) => sum + net(sale), 0)),
    periodo: { since, until },
    currency: 'BRL',
  };
}
