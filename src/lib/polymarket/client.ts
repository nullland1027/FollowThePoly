import { ClobClient } from '@polymarket/clob-client';
import { ethers } from 'ethers';
import { POLYGON_CHAIN_ID } from './config';

let clobClientInstance: ClobClient | null = null;

export function getClobClient() {
  if (clobClientInstance) return clobClientInstance;

  // For read-only access, we don't need a signer.
  // For trading, we will need to initialize with a signer.
  // This is a basic setup.
  const provider = new ethers.JsonRpcProvider("https://polygon-rpc.com");
  
  // If we have a private key, we can create a signer
  const privateKey = process.env.PRIVATE_KEY;
  // Type assertion needed due to ethers v6 type mismatch with @polymarket/clob-client
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const signer = privateKey ? new ethers.Wallet(privateKey, provider) as any : undefined;

  clobClientInstance = new ClobClient(
    'https://clob.polymarket.com',
    POLYGON_CHAIN_ID,
    signer // Pass signer if available, otherwise it's read-only capable for some endpoints or will fail on trade actions
  );

  return clobClientInstance;
}

export async function getMarket(conditionId: string) {
  const client = getClobClient();
  return client.getMarket(conditionId);
}
