import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Validate if a string is a valid EVM-compatible address (Polygon/Ethereum)
 * Format: 0x followed by 40 hexadecimal characters
 */
export function isValidEvmAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Truncate an address for display (e.g., 0x1234...5678)
 */
export function truncateAddress(address: string, chars: number = 4): string {
  if (!isValidEvmAddress(address)) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}
