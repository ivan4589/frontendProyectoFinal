import type { CreateProductRequest, Product, UpdateProductRequest } from '../../types/product.types';

type PriceInput = number | string;
export type ProductPriceInput = {
  purchasePrice: PriceInput;
  priceNormal: PriceInput;
  priceCamino: PriceInput;
  priceEspecial: PriceInput;
  priceMayorista: PriceInput;
  minQuantityWholesale: PriceInput;
};
export const PRICE_FIELDS = ['purchasePrice', 'priceNormal', 'priceCamino', 'priceEspecial', 'priceMayorista', 'minQuantityWholesale'] as const;

function parse(value: PriceInput, label: string, optional = false): number | undefined {
  if (typeof value === 'string' && !value.trim()) {
    if (optional) return undefined;
    throw new Error(label + ': ingresa un importe');
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new Error(label + ': ingresa un número válido no negativo');
  return n;
}

export function parseProductPrices(input: ProductPriceInput) {
  const purchasePrice = parse(input.purchasePrice, 'Precio compra')!;
  const priceNormal = parse(input.priceNormal, 'Precio normal')!;
  const priceCamino = parse(input.priceCamino, 'Precio camino')!;
  const priceEspecial = parse(input.priceEspecial, 'Precio especial')!;
  const wholesale = parse(input.priceMayorista, 'Precio mayorista', true);
  const minimum = parse(input.minQuantityWholesale, 'Cantidad mínima mayorista', true);
  if (minimum !== undefined && !Number.isInteger(minimum)) throw new Error('La cantidad mínima mayorista debe ser entera');
  if (Boolean(wholesale) !== Boolean(minimum)) throw new Error('Completa ambos campos mayoristas o deja ambos vacíos para desactivarlos');
  const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  if (wholesale && round(wholesale) === 0) throw new Error('El precio mayorista debe ser al menos 0,01');
  return { purchasePrice: round(purchasePrice), priceNormal: round(priceNormal),
    priceCamino: round(priceCamino), priceEspecial: round(priceEspecial),
    priceMayorista: wholesale ? round(wholesale) : undefined,
    minQuantityWholesale: minimum || undefined };
}

export function buildProductUpdate(data: CreateProductRequest, original: Product): UpdateProductRequest {
  const patch: UpdateProductRequest = { ...data };
  delete patch.stock;
  delete patch.reservedStock;
  for (const field of PRICE_FIELDS) {
    const next = data[field] ?? null;
    const previous = original[field] ?? null;
    if (next === previous) delete patch[field];
    else if (field === 'priceMayorista' || field === 'minQuantityWholesale') patch[field] = next;
  }
  return patch;
}

export function hasPriceChanges(patch: UpdateProductRequest) {
  return PRICE_FIELDS.some(field => patch[field] !== undefined);
}
