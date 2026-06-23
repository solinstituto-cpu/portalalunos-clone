import type { CashMovement, Sale, SaleItem } from '../types';

const PRODUCT_SALE_ID_RE = /Venda produtos\s*#\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

function formatSaleItems(items: SaleItem[]): string {
  if (!items.length) return 'Itens não informados';
  return items
    .map((item) => {
      const name = item.productName?.trim() || 'Produto';
      const qty = Number(item.quantity) || 1;
      return qty > 1 ? `${name} (${qty}x)` : name;
    })
    .join(', ');
}

/** Descrição legível para lançamento de venda de produtos no caixa. */
export function formatProductSaleMovementDescription(
  items: SaleItem[],
  customerName?: string
): string {
  const itemsLabel = formatSaleItems(items);
  const client = customerName?.trim();
  if (client) {
    return `Venda produtos — ${client} — ${itemsLabel}`;
  }
  return `Venda produtos — ${itemsLabel}`;
}

export function extractProductSaleIdFromDescription(description: string): string | null {
  const match = description.match(PRODUCT_SALE_ID_RE);
  return match?.[1] ?? null;
}

export function buildProductSalesLookup(sales: Sale[]): Map<string, Sale> {
  const map = new Map<string, Sale>();
  for (const sale of sales) {
    if (sale.id) map.set(sale.id, sale);
  }
  return map;
}

/** Substitui código interno (#uuid) pelo nome dos produtos/pacotes vendidos. */
export function resolveCashMovementDescription(
  movement: Pick<CashMovement, 'description' | 'category'>,
  salesById: Map<string, Sale>
): string {
  if (movement.category !== 'Venda de produtos') {
    return movement.description;
  }

  const saleId = extractProductSaleIdFromDescription(movement.description);
  if (!saleId) {
    return movement.description;
  }

  const sale = salesById.get(saleId);
  if (!sale?.items?.length) {
    return movement.description;
  }

  return formatProductSaleMovementDescription(sale.items, sale.customerName);
}
