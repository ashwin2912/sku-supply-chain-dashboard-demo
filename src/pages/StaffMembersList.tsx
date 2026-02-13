import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { UserPlus, Trash2, Mail } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface StaffMember {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'full_access' | 'maintainer';
  is_active: boolean;
  invited_at: string;
}

export default function StaffMembersList() {
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const fetchStaffMembers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('staff_members')
        .select('*')
        .order('invited_at', { ascending: false });

      if (error) throw error;

      setStaffMembers(data || []);
    } catch (error) {
      console.error('Error fetching staff members:', error);
      showNotification("Failed to fetch staff members", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    fetchStaffMembers();
  }, [fetchStaffMembers]);

  const handleDeleteClick = (id: string) => {
    setSelectedStaffId(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedStaffId) return;

    try {
      const { error } = await supabase.functions.invoke('delete-staff-member', {
        body: { staffId: selectedStaffId }
      });

      if (error) throw error;

      showNotification("Staff member deleted successfully", "success");
      setStaffMembers(staffMembers.filter(s => s.id !== selectedStaffId));
      setDeleteDialogOpen(false);
      setSelectedStaffId(null);
    } catch (error) {
      console.error('Error deleting staff member:', error);
      showNotification("Failed to delete staff member", "error");
    }
  };

  const handleResendInvite = async (staffMember: StaffMember) => {
    setResendingEmail(staffMember.email);
    
    try {
      const { error } = await supabase.functions.invoke('send-staff-invitation', {
        body: {
          email: staffMember.email,
          firstName: staffMember.first_name,
          lastName: staffMember.last_name,
          role: staffMember.role
        }
      });

      if (error) throw error;

      showNotification("Invitation email resent successfully", "success");
    } catch (error) {
      console.error('Error resending invitation:', error);
      showNotification("Failed to resend invitation", "error");
    } finally {
      setResendingEmail(null);
    }
  };

  const getRoleLabel = (role: string) => {
    return role === 'full_access' ? 'Full Access' : 'Maintainer';
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        Active
      </span>
    ) : (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
        Pending
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading staff members...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Staff Members</h1>
              <p className="text-muted-foreground">Manage staff members and their permissions</p>
            </div>
            <Button onClick={() => navigate("/admin/add-staff")}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add New Staff Member
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        {staffMembers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No staff members found</p>
            <Button onClick={() => navigate("/admin/add-staff")}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Your First Staff Member
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {staffMembers.map((staff) => (
            <Card key={staff.id} className="hover:bg-accent/50 transition-colors">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-2">
                      <h3 className="text-lg font-semibold text-foreground">
                        {staff.first_name} {staff.last_name}
                      </h3>
                      {getStatusBadge(staff.is_active)}
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {getRoleLabel(staff.role)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-6 text-sm text-muted-foreground">
                      <span>Email: {staff.email}</span>
                      <span>
                        Invited: {new Date(staff.invited_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {!staff.is_active && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleResendInvite(staff)}
                        disabled={resendingEmail === staff.email}
                        title="Resend invitation email"
                      >
                        <Mail className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDeleteClick(staff.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Staff Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this staff member? This action cannot be undone.
              They will lose access to the admin portal immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
