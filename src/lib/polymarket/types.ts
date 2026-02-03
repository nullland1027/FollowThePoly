/**
 * Polymarket Data API types
 * These types define the expected structure of data from Polymarket's Data API
 */

/**
 * Raw position data from Polymarket Data API
 */
export interface PolymarketRawPosition {
  asset: string;
  conditionId?: string;
  title?: string;
  question?: string;
  outcome?: string;
  outcomeIndex?: number;
  size?: number | string;
  rawSize?: number | string;
  avgPrice?: number | string;
  initialValue?: number | string;
  currentValue?: number | string;
  price?: number | string;
  percentPnl?: number | string;
  realizedPnl?: number | string;
  cashBalance?: number | string;
  curPrice?: number | string;
  market?: string;
  slug?: string;
}

/**
 * Normalized position data for UI consumption
 */
export interface NormalizedPosition {
  asset: string;
  title: string;
  outcome: 'YES' | 'NO' | 'UNKNOWN';
  size: number;
  avgPrice: number;
  currentValue: number;
  percentPnl: number;
  market: string;
}

/**
 * Safely parse a number from various input types
 */
export function safeParseNumber(value: unknown, defaultValue: number = 0): number {
  if (typeof value === 'number' && !isNaN(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
  }
  return defaultValue;
}

/**
 * Normalize raw Polymarket position data to a consistent format
 */
export function normalizePosition(raw: PolymarketRawPosition): NormalizedPosition {
  // Determine outcome - API might return it in different ways
  let outcome: 'YES' | 'NO' | 'UNKNOWN' = 'UNKNOWN';
  if (raw.outcome) {
    const upperOutcome = raw.outcome.toUpperCase();
    if (upperOutcome === 'YES' || upperOutcome === 'NO') {
      outcome = upperOutcome;
    }
  } else if (raw.outcomeIndex !== undefined) {
    outcome = raw.outcomeIndex === 0 ? 'YES' : 'NO';
  }

  return {
    asset: raw.asset || '',
    title: raw.title || raw.question || 'Unknown Market',
    outcome,
    size: safeParseNumber(raw.size ?? raw.rawSize),
    avgPrice: safeParseNumber(raw.avgPrice ?? raw.price),
    currentValue: safeParseNumber(raw.currentValue),
    percentPnl: safeParseNumber(raw.percentPnl),
    market: raw.market || raw.conditionId || raw.slug || '',
  };
}

/**
 * Validate and normalize an array of positions
 */
export function normalizePositions(rawData: unknown): NormalizedPosition[] {
  if (!Array.isArray(rawData)) {
    console.warn('Expected positions array, got:', typeof rawData);
    return [];
  }

  return rawData
    .filter((item): item is PolymarketRawPosition => 
      item !== null && typeof item === 'object' && 'asset' in item
    )
    .map(normalizePosition);
}
