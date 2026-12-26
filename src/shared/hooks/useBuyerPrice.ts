import { useTranslation } from 'react-i18next';
import {
  buyerBaseOf,
  type FeeSale,
  isPixAvailableFor,
  type MethodPrice,
  methodPricesOf,
  priceMethodsFor,
} from '../utils/platformFees';
import { usePlatformFees } from './usePlatformFees';

export interface BuyerPriceInput {
  /** Preço de cada unidade, sem taxas, e quantas são. */
  units: ReadonlyArray<{ priceMinor: number; quantity: number }>;
  sale: FeeSale;
  /** Quando já se sabe o dia do serviço: longe demais, o Pix não vale. */
  serviceStartsAt?: string;
  /** Conta do servidor com o cupom: vale no lugar da conta das unidades. */
  quote?: { subtotalMinor: number; discountMinor: number; serviceFeeMinor: number } | null;
}

export interface BuyerPriceState {
  price: {
    priceMinor: number;
    serviceFeeMinor: number;
    /** Forma de pagar que vem primeiro no idioma, e a outra, quando existe. */
    main: MethodPrice;
    other?: MethodPrice;
  } | null;
  /** A tabela de taxas não veio: sem ela não há preço completo para mostrar. */
  failed: boolean;
  retry: () => void;
}

/** Preço completo de uma escolha em cada forma de pagar (D57); quem cobra é o servidor. */
export function useBuyerPrice({
  units,
  sale,
  serviceStartsAt,
  quote,
}: BuyerPriceInput): BuyerPriceState {
  const { i18n } = useTranslation();
  const { data: fees, error, retry } = usePlatformFees();
  if (!fees) return { price: null, failed: error !== null, retry };
  const base = quote
    ? {
        priceMinor: quote.subtotalMinor - quote.discountMinor,
        serviceFeeMinor: quote.serviceFeeMinor,
      }
    : buyerBaseOf(units, sale, fees);
  const methods = priceMethodsFor(i18n.language, isPixAvailableFor(serviceStartsAt));
  const [main, other] = methodPricesOf(base, fees, methods);
  return { price: main ? { ...base, main, other } : null, failed: false, retry };
}
