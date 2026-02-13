import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { z } from "zod";

const warehouseSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  address: z.string().min(1, "Address is required").max(255),
  contact_number: z.string().min(1, "Contact number is required").max(50),
  email: z.string().email("Invalid email address").max(255),
  facility_lead: z.string().min(1, "Facility Lead is required").max(100),
  storage_size_sqft: z.string().optional().refine(
    (val) => !val || (!isNaN(Number(val)) && Number(val) > 0),
    "Storage size must be a positive number"
  ),
});

export default function AddWarehouse() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [facilityLead, setFacilityLead] = useState("");
  const [storageSizeSqft, setStorageSizeSqft] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validate input
    const result = warehouseSchema.safeParse({
      name,
      address,
      contact_number: contactNumber,
      email,
      facility_lead: facilityLead,
      storage_size_sqft: storageSizeSqft,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Check if email already exists
      const { data: existingWarehouse } = await supabase
        .from("warehouses")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (existingWarehouse) {
        setErrors({ email: "A warehouse with this email already exists" });
        setIsSubmitting(false);
        return;
      }

      // Insert the warehouse
      const insertData: any = {
        name,
        address,
        contact_number: contactNumber,
        email,
        facility_lead: facilityLead,
      };
      
      if (storageSizeSqft) {
        insertData.storage_size_sqft = parseFloat(storageSizeSqft);
      }

      const { data: warehouse, error: insertError } = await supabase
        .from("warehouses")
        .insert(insertData)
        .select()
        .single();

      if (insertError) throw insertError;

      // Send invitation immediately after creating warehouse
      const { error: inviteError } = await supabase.functions.invoke("send-warehouse-invitation", {
        body: {
          warehouseId: warehouse.id,
          email,
          name,
          facilityLead,
        },
      });

      if (inviteError) throw inviteError;

      showNotification("Warehouse created and invitation sent successfully", "success");
      navigate("/admin/warehouses");
    } catch (error) {
      console.error("Error adding warehouse:", error);
      showNotification("Failed to add warehouse", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-foreground">Add New Warehouse</h1>
          <p className="text-muted-foreground">Create a new warehouse entry</p>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Warehouse Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Warehouse Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter warehouse name"
                  className={errors.name ? "border-destructive" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address *</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter warehouse address"
                  className={errors.address ? "border-destructive" : ""}
                />
                {errors.address && (
                  <p className="text-sm text-destructive">{errors.address}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_number">Contact Number *</Label>
                <Input
                  id="contact_number"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="Enter contact number"
                  className={errors.contact_number ? "border-destructive" : ""}
                />
                {errors.contact_number && (
                  <p className="text-sm text-destructive">{errors.contact_number}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className={errors.email ? "border-destructive" : ""}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="facility_lead">Facility Lead *</Label>
                <Input
                  id="facility_lead"
                  value={facilityLead}
                  onChange={(e) => setFacilityLead(e.target.value)}
                  placeholder="Enter facility lead name"
                  className={errors.facility_lead ? "border-destructive" : ""}
                />
                {errors.facility_lead && (
                  <p className="text-sm text-destructive">{errors.facility_lead}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="storage_size_sqft">Storage Size (sq ft)</Label>
                <Input
                  id="storage_size_sqft"
                  type="number"
                  step="0.01"
                  min="0"
                  value={storageSizeSqft}
                  onChange={(e) => setStorageSizeSqft(e.target.value)}
                  placeholder="Enter storage size in square feet"
                  className={errors.storage_size_sqft ? "border-destructive" : ""}
                />
                {errors.storage_size_sqft && (
                  <p className="text-sm text-destructive">{errors.storage_size_sqft}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Optional: Warehouse owner can also set this later
                </p>
              </div>

              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/admin/warehouses")}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                  {isSubmitting ? "Adding..." : "Add Warehouse"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
