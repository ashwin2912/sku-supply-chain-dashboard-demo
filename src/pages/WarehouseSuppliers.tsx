import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { Package } from "lucide-react";

interface Supplier {
  id: string;
  user_id: string;
  company_name: string | null;
  contact_person: string | null;
  country: string | null;
}

export default function WarehouseSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showNotification } = useNotification();

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: warehouseData, error: warehouseError } = await supabase
        .from("warehouses")
        .select("*")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      if (warehouseError) throw warehouseError;
      if (!warehouseData) {
        showNotification("No warehouse found", "error");
        return;
      }

      // Fetch suppliers assigned to this warehouse using the junction table
      const { data: supplierAssignments, error: assignmentsError } = await (supabase as any)
        .from("supplier_warehouses")
        .select(`
          user_id,
          profiles:user_id (
            id,
            user_id,
            company_name,
            contact_person,
            country
          )
        `)
        .eq("warehouse_id", warehouseData.id);

      if (assignmentsError) throw assignmentsError;

      // Extract unique suppliers from assignments
      const suppliersList = (supplierAssignments || [])
        .map((assignment: any) => assignment.profiles)
        .filter(Boolean)
        .filter((supplier: Supplier, index: number, self: Supplier[]) => 
          index === self.findIndex((s: Supplier) => s.user_id === supplier.user_id)
        ) as Supplier[];

      setSuppliers(suppliersList);
    } catch (error) {
      console.error("Error fetching suppliers:", error);
      showNotification("Failed to fetch suppliers", "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading suppliers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Assigned Suppliers ({suppliers.length})</h1>

      {suppliers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No suppliers assigned yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {suppliers.map((supplier) => (
            <Card key={supplier.id} className="hover:bg-accent/50 transition-colors">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-1">
                  {supplier.company_name || "Unnamed Company"}
                </h3>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {supplier.contact_person && (
                    <span>Contact: {supplier.contact_person}</span>
                  )}
                  {supplier.country && (
                    <span>Country: {supplier.country}</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
