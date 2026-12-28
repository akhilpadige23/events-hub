import { useEffect, useState } from 'react';
import { Check, X, Loader2, Clock } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';

export function AdminHostsPage() {
  const toast = useToast();
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);

  const loadHosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .in('role', ['host_pending', 'host'])
      .order('created_at', { ascending: false });

    if (!error && data) setHosts(data);
    setLoading(false);
  };

  useEffect(() => {
    loadHosts();
  }, []);

  const updateRole = async (userId, newRole) => {
    setActingId(userId);
    const { error } = await supabase.rpc('admin_set_host_role', {
      p_user_id: userId,
      p_new_role: newRole,
    });
    setActingId(null);

    if (error) {
      toast.error(error.message || 'Could not update role.');
    } else {
      toast.success(
        newRole === 'host'
          ? 'Host approved! They can now create events.'
          : 'Host request rejected.'
      );
      loadHosts();
    }
  };

  return (
    <AppShell pageTitle="Host Approvals">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">Host Approvals</h1>
          <p className="text-sm text-text-secondary">
            Approve or reject pending club, department, student body, and faculty host accounts.
          </p>
        </div>

        {loading ? (
          <div className="card p-10 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
          </div>
        ) : hosts.length === 0 ? (
          <div className="card p-10 text-center space-y-2">
            <Clock className="h-8 w-8 text-text-muted mx-auto" />
            <p className="text-sm text-text-secondary">No host requests yet.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {hosts.map((h) => (
              <div key={h.id} className="card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-base text-text-primary">
                      {h.organization_name || h.club_name || h.full_name}
                    </h2>
                    <p className="text-xs text-text-secondary">
                      {h.host_type || 'Host'} · {h.full_name} ({h.email})
                    </p>
                    {h.phone && <p className="text-xs text-text-muted">{h.phone}</p>}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                      h.role === 'host'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {h.role === 'host' ? 'Approved' : 'Pending'}
                  </span>
                </div>

                {h.organization_description && (
                  <p className="text-xs text-text-secondary bg-surface-dim rounded-lg p-3 border border-border-subtle">
                    {h.organization_description}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  {h.role === 'host_pending' ? (
                    <>
                      <button
                        type="button"
                        disabled={actingId === h.id}
                        onClick={() => updateRole(h.id, 'host')}
                        className="btn-primary py-1.5 px-3 text-xs flex-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve Host
                      </button>
                      <button
                        type="button"
                        disabled={actingId === h.id}
                        onClick={() => updateRole(h.id, 'student')}
                        className="btn-secondary py-1.5 px-3 text-xs text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={actingId === h.id}
                      onClick={() => updateRole(h.id, 'host_pending')}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      Revoke to Pending
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
