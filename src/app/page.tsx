'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Trash2, Eye, Plus, AlertTriangle } from 'lucide-react';
import { isValidEvmAddress, truncateAddress } from '@/lib/utils';
import type { NormalizedPosition } from '@/lib/polymarket/types';

// --- Types ---
interface WatchlistUser {
  id: number;
  address: string;
  createdAt: string;
  followed: boolean;
}

// --- Components ---

function PositionsViewer({ address }: { address: string }) {
  const { data: positions, isLoading, error } = useQuery<NormalizedPosition[]>({
    queryKey: ['positions', address],
    queryFn: async () => {
      const res = await fetch(`/api/positions?address=${address}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch positions');
      }
      return res.json();
    },
  });

  if (isLoading) return <div className="p-4 text-center text-slate-500">Loading positions...</div>;
  if (error) return <div className="p-4 text-center text-red-500">{error.message}</div>;
  if (!positions || positions.length === 0) return <div className="p-4 text-center text-slate-500">No active positions.</div>;

  return (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
      {positions.map((pos, idx) => (
        <Card key={idx} className="bg-slate-50">
          <CardContent className="pt-4 pb-4">
             <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <h4 className="text-sm font-medium leading-tight mb-1 line-clamp-2">{pos.title}</h4>
                  <div className="flex gap-2 items-center text-xs text-slate-500">
                     <span className={`px-1.5 py-0.5 rounded font-bold ${ 
                       pos.outcome === 'YES' ? 'bg-green-100 text-green-700' : 
                       pos.outcome === 'NO' ? 'bg-red-100 text-red-700' : 'bg-slate-200'
                     }`}>
                      {pos.outcome}
                    </span>
                    <span>Size: {pos.size.toFixed(1)}</span>
                    <span>@ ${(pos.avgPrice * 100).toFixed(1)}¢</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold">${pos.currentValue.toFixed(2)}</div>
                  <div className={`text-xs font-medium ${pos.percentPnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {pos.percentPnl >= 0 ? '+' : ''}{(pos.percentPnl * 100).toFixed(1)}%
                  </div>
                </div>
             </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Delete Confirmation Dialog Component
function DeleteConfirmDialog({ 
  address, 
  onConfirm, 
  isPending 
}: { 
  address: string; 
  onConfirm: () => void; 
  isPending: boolean;
}) {
  const [open, setOpen] = useState(false);

  const handleConfirm = () => {
    onConfirm();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="text-slate-400 hover:text-red-500"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            Confirm Delete
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to remove this address from your watchlist?
            <span className="block mt-2 font-mono text-xs bg-slate-100 p-2 rounded break-all">
              {address}
            </span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button 
            variant="destructive" 
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Home() {
  const [newAddress, setNewAddress] = useState('');
  const [addressError, setAddressError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch Watchlist
  const { data: watchlist, isLoading: isListLoading } = useQuery<WatchlistUser[]>({
    queryKey: ['watchlist'],
    queryFn: async () => {
      const res = await fetch('/api/watchlist');
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
  });

  // Add Mutation
  const addMutation = useMutation({
    mutationFn: async (addr: string) => {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: addr }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to add address');
      }
      return res.json();
    },
    onSuccess: () => {
      setNewAddress('');
      setAddressError(null);
      queryClient.invalidateQueries({ queryKey: ['watchlist'] });
    },
    onError: (error: Error) => {
      setAddressError(error.message);
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (addr: string) => {
      await fetch(`/api/watchlist?address=${addr}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlist'] });
    },
  });

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNewAddress(value);
    
    // Clear error when user starts typing
    if (addressError) setAddressError(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newAddress) {
      setAddressError('Please enter an address');
      return;
    }

    // Frontend validation before sending to API
    if (!isValidEvmAddress(newAddress)) {
      setAddressError('Invalid Polygon address format. Must be 0x followed by 40 hex characters.');
      return;
    }

    addMutation.mutate(newAddress);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">FollowThePoly 🦅</h1>
            <p className="text-slate-500">Watchlist & Copy Trading (Polygon)</p>
          </div>
          
          <form onSubmit={handleAdd} className="flex flex-col w-full md:w-auto gap-1">
            <div className="flex gap-2">
              <Input 
                placeholder="Add Polygon address (0x...)" 
                value={newAddress}
                onChange={handleAddressChange}
                className={`font-mono w-full md:w-80 ${addressError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
              />
              <Button type="submit" disabled={addMutation.isPending}>
                {addMutation.isPending ? '...' : <Plus className="w-4 h-4" />}
              </Button>
            </div>
            {addressError && (
              <p className="text-xs text-red-500 mt-1">{addressError}</p>
            )}
          </form>
        </div>

        {/* Watchlist Grid */}
        {isListLoading ? (
          <p>Loading watchlist...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {watchlist?.map((user) => (
              <Card key={user.id} className="group hover:shadow-lg transition-all">
                <CardHeader className="pb-2">
                  <CardTitle className="font-mono text-sm truncate" title={user.address}>
                    {truncateAddress(user.address, 6)}
                  </CardTitle>
                  <CardDescription>
                    Added {new Date(user.createdAt).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-2 flex justify-between">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Eye className="w-4 h-4" /> View Positions
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Positions</DialogTitle>
                        <DialogDescription className="font-mono text-xs break-all">
                          {user.address}
                        </DialogDescription>
                      </DialogHeader>
                      <PositionsViewer address={user.address} />
                    </DialogContent>
                  </Dialog>

                  <DeleteConfirmDialog 
                    address={user.address}
                    onConfirm={() => deleteMutation.mutate(user.address)}
                    isPending={deleteMutation.isPending}
                  />
                </CardFooter>
              </Card>
            ))}

            {watchlist?.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-400 border-2 border-dashed rounded-xl">
                No traders in watchlist. Add one to start tracking.
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}