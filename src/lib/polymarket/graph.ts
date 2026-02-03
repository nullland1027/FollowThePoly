import { POLYMARKET_DATA_API_URL } from './config';

export interface Position {
  asset: string;
  title: string;
  size: number;
  value: number;
  price: number;
  side: 'YES' | 'NO'; // Data API usually returns outcome like this or we infer it
  outcome: string; 
  market: string; // Market ID
}

// Data API Response structure validation might be needed, but let's start with a flexible type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DataApiPosition = any;

export async function getUserPositions(address: string) {
  const url = `${POLYMARKET_DATA_API_URL}/positions?user=${address}`;
  
  const res = await fetch(url, {
    headers: {
      'Accept': 'application/json'
    },
    next: { revalidate: 10 } // Cache for 10 seconds
  });

  if (!res.ok) {
    throw new Error(`Polymarket Data API Error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  
  // The Data API returns an array of positions directly or wrapped.
  // Based on common patterns, let's assume it returns a list.
  // We need to map it to our UI's expected format if it differs, 
  // but for now let's return the raw data and adapt the UI to it.
  return data;
}