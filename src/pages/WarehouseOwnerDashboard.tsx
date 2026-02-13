import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { Building2, Package, Mail, Phone, MapPin, Edit, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

interface Supplier {
  id: string;
  user_id: string;
  company_name: string | null;
  contact_person: string | null;
  country: string | null;
}

interface Warehouse {
  id: string;
  name: string;
  address: string;
  contact_number: string;
  email: string;
  storage_size_sqft?: number | null;
  created_at: string;
}

export default function WarehouseOwnerDashboard() {
  const [warehouse, setWarehouse] = useState<Warehouse | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [storageSizeSqft, setStorageSizeSqft] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  useEffect(() => {
    fetchWarehouseAndSuppliers();
  }, []);

  const fetchWarehouseAndSuppliers = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/warehouse/login");
        return;
      }

      // Fetch warehouse owned by this user
      const { data: warehouseData, error: warehouseError } = await supabase
        .from("warehouses")
        .select("*")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      if (warehouseError) throw warehouseError;

      if (!warehouseData) {
        showNotification("No warehouse found for this user", "error");
        setIsLoading(false);
        return;
      }

      setWarehouse(warehouseData as unknown as Warehouse);
      setStorageSizeSqft((warehouseData as any).storage_size_sqft?.toString() || "");

      // Fetch suppliers assigned to this warehouse using junction table
      const { data: supplierAssignments, error: suppliersError } = await (supabase as any)
        .from("supplier_warehouses")
        .select(`
          user_id,
          profiles:user_id (
            id,
            user_id,
            company_name,
            contact_person,
            country,
            created_at,
            updated_at
          )
        `)
        .eq("warehouse_id", warehouseData.id);

      if (suppliersError) throw suppliersError;

      // Extract unique suppliers from assignments
      const suppliersList = (supplierAssignments || [])
        .map((assignment: any) => assignment.profiles)
        .filter(Boolean)
        .filter((supplier: any, index: number, self: any[]) => 
          index === self.findIndex((s: any) => s.user_id === supplier.user_id)
        );

      setSuppliers(suppliersList || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      showNotification("Failed to fetch data", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    // Clear all localStorage and sessionStorage to ensure tokens are cleared
    localStorage.clear();
    sessionStorage.clear();
    navigate("/warehouse/login");
  };

  const handleSaveStorageSize = async () => {
    if (!warehouse) return;

    const storageSize = storageSizeSqft ? parseFloat(storageSizeSqft) : null;
    
    if (storageSize !== null && (isNaN(storageSize) || storageSize < 0)) {
      showNotification("Storage size must be a positive number", "error");
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("warehouses")
        .update({ storage_size_sqft: storageSize })
        .eq("id", warehouse.id);

      if (error) throw error;

      setWarehouse({ ...warehouse, storage_size_sqft: storageSize });
      setIsEditing(false);
      showNotification("Storage size updated successfully", "success");
    } catch (error) {
      console.error("Error updating storage size:", error);
      showNotification("Failed to update storage size", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setStorageSizeSqft(warehouse?.storage_size_sqft?.toString() || "");
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!warehouse) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="py-12 text-center">
            <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">No warehouse assigned to your account</p>
            <Button onClick={handleSignOut}>Sign Out</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Welcome, {warehouse.name}!</h1>
          <p className="text-muted-foreground">
            Approved on {format(new Date(warehouse.created_at), "MMMM dd, yyyy")}
          </p>
        </div>
      </div>
      {/* Warehouse Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-primary/10 p-3 rounded-full">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>Warehouse Details</CardTitle>
                <p className="text-sm text-muted-foreground">Your warehouse information</p>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>{warehouse.address}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span>{warehouse.contact_number}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{warehouse.email}</span>
            </div>
          </div>
          
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-2">
              <Label htmlFor="storage_size_sqft" className="text-sm font-medium">
                Storage Size (sq ft) *
              </Label>
              {!isEditing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
            </div>
            {isEditing ? (
              <div className="space-y-2">
                <Input
                  id="storage_size_sqft"
                  type="number"
                  step="0.01"
                  min="0"
                  value={storageSizeSqft}
                  onChange={(e) => setStorageSizeSqft(e.target.value)}
                  placeholder="Enter storage size in square feet"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleSaveStorageSize}
                    disabled={isSaving}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-sm">
                {warehouse.storage_size_sqft 
                  ? `${warehouse.storage_size_sqft.toLocaleString()} sq ft`
                  : <span className="text-muted-foreground">Not set</span>
                }
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Package className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Quick Overview</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Assigned Suppliers</p>
              <p className="text-2xl font-bold">{suppliers.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
