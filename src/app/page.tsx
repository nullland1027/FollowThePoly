'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Trash2, Eye, Plus, AlertTriangle, User, Link, Unlink, RefreshCw } from 'lucide-react';
import { isValidEvmAddress, truncateAddress } from '@/lib/utils';
import type { NormalizedPosition } from '@/lib/polymarket/types';

// --- Types ---
interface WatchlistUser {
  id: number;
  address: string;
  createdAt: string;
  followed: boolean;
}

interface MyAccount {
  id: number;
  address: string;
  nickname: string | null;
  createdAt: string;
  updatedAt: string;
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

// Inline Positions Display (for My Account section)
function MyPositionsDisplay({ address }: { address: string }) {
  const { data: positions, isLoading, error, refetch, isFetching } = useQuery<NormalizedPosition[]>({
    queryKey: ['my-positions', address],
    queryFn: async () => {
      const res = await fetch(`/api/positions?address=${address}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch positions');
      }
      return res.json();
    },
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  // Calculate total value
  const totalValue = positions?.reduce((sum, pos) => sum + pos.currentValue, 0) || 0;

  if (isLoading) return <div className="text-center text-slate-500 py-4">Loading your positions...</div>;
  if (error) return <div className="text-center text-red-500 py-4">{error.message}</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-lg font-semibold">
          Total Value: <span className="text-green-600">${totalValue.toFixed(2)}</span>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {(!positions || positions.length === 0) ? (
        <div className="text-center text-slate-500 py-4">No active positions.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {positions.map((pos, idx) => (
            <Card key={idx} className="bg-white border-slate-200">
              <CardContent className="pt-3 pb-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium leading-tight mb-1 line-clamp-2">{pos.title}</h4>
                    <div className="flex gap-2 items-center text-xs text-slate-500">
                      <span className={`px-1.5 py-0.5 rounded font-bold ${ 
                        pos.outcome === 'YES' ? 'bg-green-100 text-green-700' : 
                        pos.outcome === 'NO' ? 'bg-red-100 text-red-700' : 'bg-slate-200'
                      }`}>
                        {pos.outcome}
                      </span>
                      <span>Size: {pos.size.toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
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
      )}
    </div>
  );
}

// My Account Section Component
function MyAccountSection() {
  const [bindAddress, setBindAddress] = useState('');
  const [nickname, setNickname] = useState('');
  const [bindError, setBindError] = useState<string | null>(null);
  const [showBindForm, setShowBindForm] = useState(false);
  const queryClient = useQueryClient();

  // Fetch my account
  const { data: myAccount, isLoading } = useQuery<MyAccount | null>({
    queryKey: ['my-account'],
    queryFn: async () => {
      const res = await fetch('/api/my-account');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
  });

  // Bind account mutation
  const bindMutation = useMutation({
    mutationFn: async ({ address, nickname }: { address: string; nickname?: string }) => {
      const res = await fetch('/api/my-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, nickname }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to bind account');
      }
      return res.json();
    },
    onSuccess: () => {
      setBindAddress('');
      setNickname('');
      setBindError(null);
      setShowBindForm(false);
      queryClient.invalidateQueries({ queryKey: ['my-account'] });
    },
    onError: (error: Error) => {
      setBindError(error.message);
    },
  });

  // Unbind account mutation
  const unbindMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/my-account', { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to unbind');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-account'] });
      queryClient.invalidateQueries({ queryKey: ['my-positions'] });
    },
  });

  const handleBind = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bindAddress) {
      setBindError('Please enter an address');
      return;
    }
    if (!isValidEvmAddress(bindAddress)) {
      setBindError('Invalid Polygon address format. Must be 0x followed by 40 hex characters.');
      return;
    }
    bindMutation.mutate({ address: bindAddress, nickname: nickname || undefined });
  };

  if (isLoading) {
    return (
      <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
        <CardContent className="py-8 text-center">Loading...</CardContent>
      </Card>
    );
  }

  // No account bound - show bind form
  if (!myAccount) {
    return (
      <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <User className="w-5 h-5" />
            My Account
          </CardTitle>
          <CardDescription className="text-indigo-100">
            Bind your Polygon address to track your positions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!showBindForm ? (
            <Button 
              onClick={() => setShowBindForm(true)}
              className="bg-white text-indigo-600 hover:bg-indigo-50 gap-2"
            >
              <Link className="w-4 h-4" />
              Bind My Account
            </Button>
          ) : (
            <form onSubmit={handleBind} className="space-y-3">
              <div>
                <Input
                  placeholder="Your Polygon address (0x...)"
                  value={bindAddress}
                  onChange={(e) => {
                    setBindAddress(e.target.value);
                    if (bindError) setBindError(null);
                  }}
                  className={`bg-white/10 border-white/30 text-white placeholder:text-white/50 ${bindError ? 'border-red-300' : ''}`}
                />
              </div>
              <div>
                <Input
                  placeholder="Nickname (optional)"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="bg-white/10 border-white/30 text-white placeholder:text-white/50"
                />
              </div>
              {bindError && (
                <p className="text-red-200 text-sm">{bindError}</p>
              )}
              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={bindMutation.isPending}
                  className="bg-white text-indigo-600 hover:bg-indigo-50"
                >
                  {bindMutation.isPending ? 'Binding...' : 'Confirm Bind'}
                </Button>
                <Button 
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setShowBindForm(false);
                    setBindError(null);
                  }}
                  className="text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    );
  }

  // Account bound - show positions
  return (
    <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <User className="w-5 h-5" />
              {myAccount.nickname || 'My Account'}
            </CardTitle>
            <CardDescription className="text-indigo-100 font-mono text-xs mt-1">
              {truncateAddress(myAccount.address, 8)}
            </CardDescription>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm"
                className="text-white/70 hover:text-white hover:bg-white/10 gap-1"
              >
                <Unlink className="w-4 h-4" />
                Unbind
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  Unbind Account
                </DialogTitle>
                <DialogDescription>
                  Are you sure you want to unbind your account?
                  <span className="block mt-2 font-mono text-xs bg-slate-100 p-2 rounded break-all">
                    {myAccount.address}
                  </span>
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-0">
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button 
                    variant="destructive" 
                    onClick={() => unbindMutation.mutate()}
                    disabled={unbindMutation.isPending}
                  >
                    {unbindMutation.isPending ? 'Unbinding...' : 'Unbind'}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="bg-white rounded-lg p-4 text-slate-900">
          <MyPositionsDisplay address={myAccount.address} />
        </div>
      </CardContent>
    </Card>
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
        <div className="text-center md:text-left">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">FollowThePoly 🦅</h1>
          <p className="text-slate-500">Track positions & Copy Trading on Polygon</p>
        </div>

        {/* My Account Section */}
        <MyAccountSection />

        {/* Watchlist Section */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h2 className="text-xl font-semibold text-slate-800">📋 Watchlist</h2>
            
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
    </div>
  );
}