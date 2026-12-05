import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import type { AvailableRow } from '@/lib/classBookings';
import { useOfflineSync } from '@/lib/offline-sync-context';
import {
  bookClassSession,
  cancelClassBooking,
  listBookableClassSessions,
  listMyClassBookings,
  type MyClassBooking,
} from '@/services/classes';

export type ClassesTab = 'available' | 'bookings';

/** Story 35.1: everything the Classes screen loads, books and cancels, moved out of app/(tabs)/classes/index.tsx without a change of behaviour. The screen
 * composes; the presentation is in components/ClassesAvailableList.tsx and ClassesBookingsList.tsx, and the row rules are in lib/classBookings.ts.
 *
 * MA-16. Segmented "Available"/"My Bookings" control, initial value read
 * from the `tab` route param (AC #1's Home deep-link lands on "My
 * Bookings"; direct tab-bar taps default to "Available"). Each sub-tab owns
 * an independent load/error/busy state slice and its own requestIdRef
 * stale-response guard (mirrors (tabs)/index.tsx's loadHome) -- switching
 * sub-tabs mid-fetch must never let an older response clobber newer state.
 * Lazy-loads the inactive sub-tab only on first activation (mirrors
 * history/index.tsx's Payments tab). */
export function useClasses() {
  const { t } = useTranslation();
  const { isConnected } = useOfflineSync();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [activeTab, setActiveTab] = useState<ClassesTab>(params.tab === 'bookings' ? 'bookings' : 'available');

  // The screen stays mounted across native-tab switches, so a second visit
  // to Home's Upcoming Classes deep link (AC #1) must also re-sync activeTab
  // -- the useState initializer above only fires on first mount.
  //
  // Adjusted during render rather than in an effect, per React's "adjusting
  // state when a prop changes" pattern: a synchronous setState in an effect
  // body is what react-hooks/set-state-in-effect flags, and it also meant the
  // screen painted the old tab once before correcting itself. Comparing
  // against the previous param value is what keeps this firing only on an
  // actual deep-link change rather than on every render. Dropping the
  // mount-time run changes nothing -- the useState initializer above already
  // handles the first visit.
  const [prevTabParam, setPrevTabParam] = useState(params.tab);
  if (prevTabParam !== params.tab) {
    setPrevTabParam(params.tab);
    if (params.tab === 'bookings') setActiveTab('bookings');
  }

  const [available, setAvailable] = useState<AvailableRow[]>([]);
  const [availableLoaded, setAvailableLoaded] = useState(false);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [availableLoadError, setAvailableLoadError] = useState(false);
  const [availableRefreshing, setAvailableRefreshing] = useState(false);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [bookingBusyId, setBookingBusyId] = useState<string | null>(null);

  const [bookings, setBookings] = useState<MyClassBooking[]>([]);
  const [bookingsLoaded, setBookingsLoaded] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsLoadError, setBookingsLoadError] = useState(false);
  const [bookingsRefreshing, setBookingsRefreshing] = useState(false);
  const [cancelBusyId, setCancelBusyId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const availableRequestIdRef = useRef(0);
  const bookingsRequestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const loadAvailable = useCallback(async () => {
    const requestId = ++availableRequestIdRef.current;
    const isCurrent = () => availableRequestIdRef.current === requestId;
    const rows = await listBookableClassSessions();
    if (!isCurrent()) return true;
    if (rows === null) {
      setAvailableLoadError(true);
      return false;
    }
    setAvailable(rows);
    setAvailableLoadError(false);
    return true;
  }, []);

  const loadBookings = useCallback(async () => {
    const requestId = ++bookingsRequestIdRef.current;
    const isCurrent = () => bookingsRequestIdRef.current === requestId;
    const rows = await listMyClassBookings();
    if (!isCurrent()) return true;
    if (rows === null) {
      setBookingsLoadError(true);
      return false;
    }
    setBookings(rows);
    setBookingsLoadError(false);
    return true;
  }, []);

  useEffect(() => {
    if (activeTab !== 'available' || availableLoaded) return;
    setAvailableLoaded(true);
    setAvailableLoading(true);
    void loadAvailable().finally(() => setAvailableLoading(false));
  }, [activeTab, availableLoaded, loadAvailable]);

  useEffect(() => {
    if (activeTab !== 'bookings' || bookingsLoaded) return;
    setBookingsLoaded(true);
    setBookingsLoading(true);
    void loadBookings().finally(() => setBookingsLoading(false));
  }, [activeTab, bookingsLoaded, loadBookings]);

  async function handleAvailableRefresh() {
    const hadRows = available.length > 0;
    setAvailableRefreshing(true);
    const ok = await loadAvailable();
    setAvailableRefreshing(false);
    if (!ok && hadRows) showToast(t('classes.available.refreshError'));
  }

  async function handleAvailableRetry() {
    setAvailableLoading(true);
    await loadAvailable();
    setAvailableLoading(false);
  }

  async function handleBookingsRefresh() {
    const hadRows = bookings.length > 0;
    setBookingsRefreshing(true);
    const ok = await loadBookings();
    setBookingsRefreshing(false);
    if (!ok && hadRows) showToast(t('classes.bookings.refreshError'));
  }

  async function handleBookingsRetry() {
    setBookingsLoading(true);
    await loadBookings();
    setBookingsLoading(false);
  }

  function toggleExpanded(sessionId: string) {
    setExpandedSessionId((prev) => (prev === sessionId ? null : sessionId));
  }

  async function handleBook(session: AvailableRow) {
    if (!isConnected || bookingBusyId) return;
    setBookingBusyId(session.classSessionId);
    const result = await bookClassSession(session.classSessionId);
    setBookingBusyId(null);

    if (result.status === 'success') {
      setAvailable((prev) =>
        prev.map((row) =>
          row.classSessionId === session.classSessionId
            ? { ...row, bookedCount: row.bookedCount + 1, myBookingId: result.booking.id }
            : row,
        ),
      );
      return;
    }
    // Story 11.8 AC #4: neutral suspension copy, never the generic book error.
    if (result.status === 'gym_suspended') {
      showToast(t('common.gymSuspended'));
      return;
    }
    if (result.status === 'already_booked') {
      // Idempotent: the server considers this session already booked even
      // though local state hadn't caught up. No real booking id is
      // returned here, but Available's row action never needs one -- only
      // My Bookings' Cancel action does, and that list is refreshed
      // independently. `optimisticBooked` (not myBookingId) carries this,
      // so myBookingId always stays either null or a real booking id.
      setAvailable((prev) =>
        prev.map((row) => (row.classSessionId === session.classSessionId ? { ...row, optimisticBooked: true } : row)),
      );
      return;
    }
    if (result.status === 'full') {
      setAvailable((prev) =>
        prev.map((row) =>
          row.classSessionId === session.classSessionId ? { ...row, bookedCount: Math.max(row.bookedCount, row.capacity) } : row,
        ),
      );
      showToast(t('classes.available.raceLost'));
      return;
    }
    if (result.status === 'ineligible') {
      showToast(t('classes.available.ineligible'));
      return;
    }
    showToast(t('classes.available.bookError'));
  }

  function handleCancelPress(booking: MyClassBooking) {
    if (!isConnected || cancelBusyId) return;
    Alert.alert(t('classes.bookings.cancelConfirmTitle'), undefined, [
      {
        text: t('classes.bookings.cancelConfirmAction'),
        style: 'destructive',
        onPress: () => void handleCancelConfirmed(booking.bookingId),
      },
      { text: t('classes.bookings.cancelConfirmKeep'), style: 'cancel' },
    ]);
  }

  async function handleCancelConfirmed(bookingId: string) {
    setCancelBusyId(bookingId);
    const result = await cancelClassBooking(bookingId);
    setCancelBusyId(null);

    if (result.status === 'success') {
      setBookings((prev) => prev.filter((row) => row.bookingId !== bookingId));
      return;
    }
    if (result.status === 'cutoff_passed') {
      void loadBookings();
      return;
    }
    // Story 11.8 AC #4: neutral suspension copy, never the generic cancel error.
    if (result.status === 'gym_suspended') {
      showToast(t('common.gymSuspended'));
      return;
    }
    showToast(t('classes.bookings.cancelError'));
  }

  return {
    isConnected,
    activeTab,
    setActiveTab,
    toast,
    available,
    availableLoading,
    availableLoadError,
    availableRefreshing,
    expandedSessionId,
    bookingBusyId,
    bookings,
    bookingsLoading,
    bookingsLoadError,
    bookingsRefreshing,
    cancelBusyId,
    handleAvailableRefresh,
    handleAvailableRetry,
    handleBookingsRefresh,
    handleBookingsRetry,
    toggleExpanded,
    handleBook,
    handleCancelPress,
  };
}
