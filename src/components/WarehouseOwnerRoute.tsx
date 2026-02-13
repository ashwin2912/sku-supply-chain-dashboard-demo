import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface WarehouseOwnerRouteProps {
  children: React.ReactNode;
}

export default function WarehouseOwnerRoute({ children }: WarehouseOwnerRouteProps) {
  const { user, loading: authLoading } = useAuth();
  const [isWarehouseOwner, setIsWarehouseOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkWarehouseOwner = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('warehouse_owners')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;
        setIsWarehouseOwner(!!data);
      } catch (error) {
        console.error('Error checking warehouse owner:', error);
        setIsWarehouseOwner(false);
      } finally {
        setLoading(false);
      }
    };

    checkWarehouseOwner();
  }, [user]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/warehouse/login" replace />;
  }

  if (!isWarehouseOwner) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}
