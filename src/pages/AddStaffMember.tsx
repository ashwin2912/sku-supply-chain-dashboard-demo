import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { staffMemberSchema } from "@/lib/validation-schemas";

export default function AddStaffMember() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"full_access" | "maintainer">("maintainer");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    // Validate input
    const validation = staffMemberSchema.safeParse({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      role
    });

    if (!validation.success) {
      const fieldErrors = validation.error.flatten().fieldErrors;
      setErrors({
        firstName: fieldErrors.firstName?.[0] || '',
        lastName: fieldErrors.lastName?.[0] || '',
        email: fieldErrors.email?.[0] || '',
        role: fieldErrors.role?.[0] || ''
      });
      setIsLoading(false);
      return;
    }

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        showNotification("Authentication error", "error");
        return;
      }

      // Check if email already exists
      const { data: existingStaff } = await supabase
        .from('staff_members')
        .select('email')
        .eq('email', email.trim())
        .maybeSingle();

      if (existingStaff) {
        setErrors({ email: 'This email is already registered as a staff member' });
        setIsLoading(false);
        return;
      }

      // Insert staff member
      const { error: insertError } = await supabase
        .from('staff_members')
        .insert({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          role,
          invited_by: user.id
        });

      if (insertError) {
        console.error('Error inserting staff member:', insertError);
        showNotification("Failed to create staff member", "error");
        return;
      }

      // Send invitation email
      const { error: emailError } = await supabase.functions.invoke('send-staff-invitation', {
        body: {
          email: email.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          role
        }
      });

      if (emailError) {
        console.error('Error sending invitation:', emailError);
        showNotification("Staff member created but failed to send invitation email", "error");
      } else {
        showNotification("Staff member created and invitation sent successfully", "success");
      }

      // Reset form
      setFirstName("");
      setLastName("");
      setEmail("");
      setRole("maintainer");
      
      // Navigate back to dashboard after a delay
      setTimeout(() => navigate("/admin/dashboard"), 1500);
    } catch (error) {
      console.error('Error creating staff member:', error);
      showNotification("An unexpected error occurred", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Add Staff Member</h1>
            <p className="text-muted-foreground">Create a new staff member account with appropriate permissions</p>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Staff Member Details</CardTitle>
            <CardDescription>
              Enter the staff member's information. They will receive an invitation email to set up their password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    type="text"
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className={errors.firstName ? "border-destructive" : ""}
                    required
                  />
                  {errors.firstName && (
                    <p className="text-sm font-medium text-destructive">{errors.firstName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    type="text"
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className={errors.lastName ? "border-destructive" : ""}
                    required
                  />
                  {errors.lastName && (
                    <p className="text-sm font-medium text-destructive">{errors.lastName}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john.doe@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={errors.email ? "border-destructive" : ""}
                  required
                />
                {errors.email && (
                  <p className="text-sm font-medium text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select value={role} onValueChange={(value: "full_access" | "maintainer") => setRole(value)}>
                  <SelectTrigger id="role" className={errors.role ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_access">
                      <div>
                        <div className="font-medium">Full Access</div>
                        <div className="text-sm text-muted-foreground">Can create and manage other staff members</div>
                      </div>
                    </SelectItem>
                    <SelectItem value="maintainer">
                      <div>
                        <div className="font-medium">Maintainer</div>
                        <div className="text-sm text-muted-foreground">Can view and manage suppliers only</div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                {errors.role && (
                  <p className="text-sm font-medium text-destructive">{errors.role}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Creating Staff Member..." : "Create Staff Member"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
