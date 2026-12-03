import { describe, expect, it } from 'vitest';
import { buildProductUpdate, hasPriceChanges, parseProductPrices } from './productPricing';
import type { Product, CreateProductRequest } from '../../types/product.types';

const input = { purchasePrice: 100, priceNormal: 110, priceCamino: 115,
  priceEspecial: 105, priceMayorista: 103, minQuantityWholesale: 10 };
const original = { ...input, stock: 20 } as Product;
const data: CreateProductRequest = { ...input, name: 'Producto', providerId: 'p', categoryId: 'c', stock: 1 };

describe('edición de precios', () => {
  it('conserva cero explícito y redondea a dos decimales', () => {
    expect(parseProductPrices({ ...input, priceEspecial: 0, priceNormal: 115.123 })).toMatchObject({ priceEspecial: 0, priceNormal: 115.12 });
  });
  it.each(['', -1, NaN, Infinity])('rechaza un precio inválido %s', value => {
    expect(() => parseProductPrices({ ...input, priceNormal: value })).toThrow();
  });
  it('requiere ambos valores mayoristas y cantidad entera', () => {
    expect(() => parseProductPrices({ ...input, priceMayorista: '' })).toThrow();
    expect(() => parseProductPrices({ ...input, minQuantityWholesale: 1.5 })).toThrow();
  });
  it('envía null al eliminar la configuración mayorista', () => {
    const prices = parseProductPrices({ ...input, priceMayorista: '', minQuantityWholesale: '' });
    const patch = buildProductUpdate({ ...data, ...prices }, original);
    expect(patch).toMatchObject({ priceMayorista: null, minQuantityWholesale: null });
    expect(hasPriceChanges(patch)).toBe(true);
  });
  it('omite stock y precios no modificados', () => {
    const patch = buildProductUpdate({ ...data, priceNormal: 120 }, original);
    expect(patch.priceNormal).toBe(120);
    expect(patch).not.toHaveProperty('stock');
    expect(patch).not.toHaveProperty('purchasePrice');
    expect(hasPriceChanges(buildProductUpdate(data, original))).toBe(false);
  });
});
