import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<'admin' | 'supplier' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRole = async () => {
      if (!user) {
        setRole(null);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .rpc('get_user_role', { _user_id: user.id });

        if (error) {
          console.error('Error fetching user role:', error);
          setRole('supplier'); // Default to supplier
        } else {
          setRole(data || 'supplier');
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
        setRole('supplier'); // Default to supplier
      } finally {
        setLoading(false);
      }
    };

    fetchRole();
  }, [user]);

  const isAdmin = role === 'admin';
  const isSupplier = role === 'supplier';

  return { role, isAdmin, isSupplier, loading };
}