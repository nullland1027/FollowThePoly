import { NextRequest, NextResponse } from 'next/server';
import { getUserPositions } from '@/lib/polymarket/graph';
import { isValidEvmAddress } from '@/lib/utils';
import { normalizePositions } from '@/lib/polymarket/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const address = searchParams.get('address');

  if (!address) {
    return NextResponse.json({ error: 'Address is required' }, { status: 400 });
  }

  // Validate Polygon/EVM address format
  if (!isValidEvmAddress(address)) {
    return NextResponse.json(
      { error: 'Invalid address format' },
      { status: 400 }
    );
  }

  try {
    const rawPositions = await getUserPositions(address);
    // Normalize the data to ensure consistent format for the UI
    const positions = normalizePositions(rawPositions);
    return NextResponse.json(positions);
  } catch (error) {
    console.error('Failed to fetch positions:', error);
    
    // Provide more specific error messages
    if (error instanceof Error) {
      if (error.message.includes('429')) {
        return NextResponse.json({ error: 'Rate limited. Please try again later.' }, { status: 429 });
      }
      if (error.message.includes('404')) {
        return NextResponse.json({ error: 'No positions found for this address' }, { status: 404 });
      }
    }
    
    return NextResponse.json({ error: 'Failed to fetch positions from Polymarket' }, { status: 500 });
  }
}
