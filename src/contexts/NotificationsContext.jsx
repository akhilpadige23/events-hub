import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);

  const refreshNotifications = useCallback(async () => {
    if (!user?.id || !isSupabaseConfigured) {
      setItems([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    setLoading(true);

    const [listRes, countRes] = await Promise.all([
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(15),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('read', false),
    ]);

    // Ignore stale responses if a newer fetch or user switch happened
    if (reqId !== requestIdRef.current) return;

    if (!listRes.error && listRes.data) {
      setItems(listRes.data);
    }

    if (!countRes.error && typeof countRes.count === 'number') {
      setUnreadCount(countRes.count);
    } else if (!listRes.error && listRes.data) {
      setUnreadCount(listRes.data.filter((n) => !n.read).length);
    }

    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const markRead = useCallback(
    async (id) => {
      if (!user?.id) return;
      const target = items.find((n) => n.id === id);
      if (!target || target.read) return;

      // Optimistic update
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));

      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        // Roll back on failure
        setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
        setUnreadCount((prev) => prev + 1);
      }
    },
    [user?.id, items]
  );

  const markAllRead = useCallback(async () => {
    if (!user?.id || unreadCount === 0) return;

    const prevItems = items;
    const prevCount = unreadCount;

    // Optimistic update
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);

    if (error) {
      setItems(prevItems);
      setUnreadCount(prevCount);
    }
  }, [user?.id, items, unreadCount]);

  return (
    <NotificationsContext.Provider
      value={{
        items,
        unreadCount,
        loading,
        refreshNotifications,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return ctx;
}
