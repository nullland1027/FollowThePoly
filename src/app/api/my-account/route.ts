import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { isValidEvmAddress } from '@/lib/utils';

// GET - Get my account
export async function GET() {
  try {
    // Only one account is allowed, get the first one
    const account = await prisma.myAccount.findFirst();
    return NextResponse.json(account);
  } catch (error) {
    console.error('Failed to fetch my account:', error);
    return NextResponse.json({ error: 'Failed to fetch account' }, { status: 500 });
  }
}

// POST - Bind my account
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { address, nickname } = body;

    if (!address) {
      return NextResponse.json({ error: 'Address is required' }, { status: 400 });
    }

    // Validate Polygon/EVM address format
    if (!isValidEvmAddress(address)) {
      return NextResponse.json(
        { error: 'Invalid address format. Please enter a valid Polygon address (0x...)' },
        { status: 400 }
      );
    }

    // Check if an account already exists
    const existingAccount = await prisma.myAccount.findFirst();
    
    if (existingAccount) {
      // Update existing account
      const updated = await prisma.myAccount.update({
        where: { id: existingAccount.id },
        data: { 
          address, 
          nickname: nickname || null,
          updatedAt: new Date()
        },
      });
      return NextResponse.json(updated);
    } else {
      // Create new account
      const account = await prisma.myAccount.create({
        data: { 
          address, 
          nickname: nickname || null 
        },
      });
      return NextResponse.json(account);
    }
  } catch (error) {
    console.error('Failed to bind account:', error);
    return NextResponse.json({ error: 'Failed to bind account' }, { status: 500 });
  }
}

// DELETE - Unbind my account
export async function DELETE() {
  try {
    // Delete all accounts (there should only be one)
    await prisma.myAccount.deleteMany();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to unbind account:', error);
    return NextResponse.json({ error: 'Failed to unbind account' }, { status: 500 });
  }
}
