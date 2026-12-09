
import { useState, useEffect, createContext, useContext } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/sonner';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PENDING_ACCESS_MESSAGE =
  'Je account is aangemaakt, maar nog niet gekoppeld aan een speler. Een beheerder koppelt je account; daarna kun je inloggen.';
const NO_ACCESS_MESSAGE = 'Dit account heeft geen toegang meer.';

// New accounts only get access once an admin links them to a player (human in the loop).
// Tell them that, instead of the message for archived accounts.
const noAccessMessage = async (): Promise<string> => {
  const { data, error } = await supabase.rpc('get_my_access_status');
  if (!error && data === 'pending') return PENDING_ACCESS_MESSAGE;
  return NO_ACCESS_MESSAGE;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    let revision = 0;
    const validateSession = async (candidate: Session | null) => {
      const current = ++revision;
      if (!candidate) {
        if (!disposed) { setSession(null); setUser(null); setLoading(false); }
        return;
      }
      const { data: identity, error: identityError } = await supabase.auth.getUser();
      if (disposed || current !== revision) return;
      if (identityError || !identity.user) {
        setSession(null); setUser(null); setLoading(false);
        return;
      }
      const { data: active, error } = await supabase.rpc('has_active_membership', { _user_id: identity.user.id });
      if (disposed || current !== revision) return;
      if (error || active !== true) {
        setSession(null); setUser(null); setLoading(false);
        if (!error) {
          toast.error(await noAccessMessage(), { duration: 10000 });
          await supabase.auth.signOut({ scope: 'local' });
        }
        return;
      }
      setSession(candidate); setUser(identity.user); setLoading(false);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, candidate) => {
        // Run SDK requests outside the auth listener's internal lock.
        setTimeout(() => { if (!disposed) void validateSession(candidate); }, 0);
      }
    );

    supabase.auth.getSession().then(({ data: { session: candidate } }) => {
      if (!disposed) void validateSession(candidate);
    });

    const recheck = () => {
      if (document.visibilityState === 'visible') {
        void supabase.auth.getSession().then(({ data: { session: candidate } }) => {
          if (!disposed) void validateSession(candidate);
        });
      }
    };
    document.addEventListener('visibilitychange', recheck);
    window.addEventListener('focus', recheck);
    return () => {
      disposed = true;
      revision++;
      subscription.unsubscribe();
      document.removeEventListener('visibilitychange', recheck);
      window.removeEventListener('focus', recheck);
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
