'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/shared/pagination';
import { api } from '@/lib/api/client';
import { formatCurrency, formatDate, formatTime } from '@/lib/utils';

const statusColors = {
  pending: 'warning', confirmed: 'info', checked_in: 'indigo',
  checked_out: 'purple', completed: 'success', cancelled: 'destructive',
};

const statusIcons = {
  pending: '⏳', confirmed: '✅', checked_in: '📌',
  checked_out: '🚗', completed: '✔️', cancelled: '❌',
};

export default function MyBookingsPage() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/bookings');
    }
  }, [isLoading, isAuthenticated]);

  const loadBookings = useCallback(async () => {
    try {
      let url = `/bookings?page=${page}&limit=10`;
      if (statusFilter) url += `&status=${statusFilter}`;
      const res = await api.get(url);
      setBookings(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    if (isAuthenticated) loadBookings();
  }, [loadBookings, isAuthenticated]);

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    setCancelling(id);
    try {
      await api.put(`/bookings/${id}/cancel`);
      loadBookings();
    } catch (err) {
      alert(err.message || 'Failed to cancel booking');
    } finally {
      setCancelling(null);
    }
  };

  const [paying, setPaying] = useState(null);

  const handlePayNow = async (booking) => {
    setPaying(booking.id);
    try {
      const txnId = 'TXN' + Date.now() + Math.random().toString(36).substring(2, 6);
      await api.post('/payments', {
        booking_id: booking.id,
        transaction_id: txnId,
        amount: booking.total_amount,
      });
      loadBookings();
    } catch (err) {
      alert(err.message || 'Payment failed');
    } finally {
      setPaying(null);
    }
  };

  const canCancel = (status) => ['pending', 'confirmed'].includes(status);

  if (isLoading || !isAuthenticated) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <PageHeader title="My Bookings" description="View and manage your parking reservations" />

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {['', 'pending', 'confirmed', 'checked_in', 'completed', 'cancelled'].map((key) => (
          <button
            key={key}
            onClick={() => { setStatusFilter(key); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
              statusFilter === key
                ? 'bg-primary text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {key ? key.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-5 bg-muted rounded w-1/3" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-4 bg-muted rounded w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-5xl mb-4">📋</p>
          <h3 className="text-lg font-semibold mb-2">No bookings found</h3>
          <p className="text-muted-foreground mb-6">
            {statusFilter ? 'No bookings match this status' : 'You haven\'t made any bookings yet'}
          </p>
          <Button onClick={() => router.push('/parking')}>Find Parking</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{statusIcons[booking.booking_status] || '📄'}</span>
                      <span className="font-mono text-sm text-muted-foreground">{booking.booking_number}</span>
                    </div>
                    <h3 className="font-semibold">{booking.Location?.name || 'N/A'}</h3>
                    {booking.Location && (
                      <p className="text-xs text-muted-foreground">
                        {booking.Location.city}, {booking.Location.state}
                      </p>
                    )}
                  </div>
                  <Badge variant={statusColors[booking.booking_status] || 'info'}>
                    {booking.booking_status?.replace('_', ' ') || 'N/A'}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm bg-muted/50 rounded-lg p-3 mb-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Slot</p>
                    <p className="font-medium">{booking.ParkingSlot?.slot_number || 'N/A'} ({booking.ParkingSlot?.floor || 'N/A'})</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Vehicle</p>
                    <p className="font-medium">{booking.vehicle_number || 'N/A'}</p>
                    <p className="text-xs capitalize text-muted-foreground">{booking.vehicle_type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Date</p>
                    <p className="font-medium">{booking.date ? formatDate(booking.date) : 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Time</p>
                    <p className="font-medium">{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</p>
                    <p className="text-xs text-muted-foreground">{booking.hours} hr{booking.hours > 1 ? 's' : ''}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Amount</p>
                    <p className="text-lg font-bold text-primary">{formatCurrency(booking.total_amount)}</p>
                    <p className="text-xs text-muted-foreground">
                      ₹{Number(booking.amount).toFixed(2)} + ₹{Number(booking.tax).toFixed(2)} tax
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {canCancel(booking.booking_status) && (
                      <Button
                        variant="danger"
                        size="sm"
                        loading={cancelling === booking.id}
                        onClick={() => handleCancel(booking.id)}
                      >
                        Cancel
                      </Button>
                    )}
                    {booking.booking_status === 'pending' && (
                      <Button size="sm" variant="outline" loading={paying === booking.id} onClick={() => handlePayNow(booking)}>Pay Now</Button>
                    )}
                    {['confirmed', 'checked_in'].includes(booking.booking_status) && (
                      <Button size="sm" variant="outline">View QR</Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
