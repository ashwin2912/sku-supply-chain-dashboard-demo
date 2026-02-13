import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useStaffRole() {
  const { user } = useAuth();
  const [staffRole, setStaffRole] = useState<'full_access' | 'maintainer' | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStaffRole = async () => {
      if (!user) {
        setStaffRole(null);
        setIsStaff(false);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .rpc('get_staff_role', { _user_id: user.id });

        if (error) {
          console.error('Error fetching staff role:', error);
          setStaffRole(null);
          setIsStaff(false);
        } else {
          setStaffRole(data);
          setIsStaff(!!data);
        }
      } catch (error) {
        console.error('Error fetching staff role:', error);
        setStaffRole(null);
        setIsStaff(false);
      } finally {
        setLoading(false);
      }
    };

    fetchStaffRole();
  }, [user]);

  const canManageStaff = staffRole === 'full_access';

  return { staffRole, isStaff, canManageStaff, loading };
}
