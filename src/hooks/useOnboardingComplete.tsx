import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useOnboardingComplete() {
  const { user } = useAuth();
  const [isComplete, setIsComplete] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkCompletion = async () => {
      if (!user) {
        setIsComplete(false);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('onboarding_complete')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Error fetching profile:', error);
          setIsComplete(false);
          setLoading(false);
          return;
        }

        setIsComplete(data?.onboarding_complete ?? false);
      } catch (error) {
        console.error('Error checking onboarding completion:', error);
        setIsComplete(false);
      } finally {
        setLoading(false);
      }
    };

    checkCompletion();

    // Set up real-time subscription
    if (user) {
      const channel = supabase
        .channel('onboarding-completion')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            checkCompletion();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  return { isComplete, loading };
}
