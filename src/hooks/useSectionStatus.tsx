import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export function useSectionStatus(sectionId: string) {
  const { user } = useAuth();
  const [status, setStatus] = useState<string>('pending');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      if (!user) {
        setStatus('pending');
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('onboarding_sections')
          .select('status')
          .eq('user_id', user.id)
          .eq('section_id', sectionId)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching section status:', error);
        }

        setStatus(data?.status || 'pending');
      } catch (error) {
        console.error('Error fetching section status:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();

    // Set up real-time subscription for status changes
    if (user) {
      const channel = supabase
        .channel(`section-status-${sectionId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'onboarding_sections',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            // Check if this change affects our section
            if (payload.new && (payload.new as any).section_id === sectionId) {
              setStatus((payload.new as any).status);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, sectionId]);

  const isApproved = status === 'verified';
  const isReadonly = status === 'submitted' || status === 'verified';

  return { status, loading, isApproved, isReadonly };
}