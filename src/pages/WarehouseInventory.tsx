import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface InventoryItem {
  id: string;
  product_name: string;
  product_description: string | null;
  quantity: number;
  user_id: string;
  profiles?: {
    company_name: string;
  };
}

export default function WarehouseInventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const { data: inventoryData, error: inventoryError } = await supabase
        .from("inventory")
        .select("id, product_name, product_description, quantity, user_id")
        .order("created_at", { ascending: false });

      if (inventoryError) throw inventoryError;

      // Fetch profiles for company names
      const userIds = [...new Set(inventoryData?.map(item => item.user_id) || [])];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, company_name")
        .in("user_id", userIds);

      // Merge the data
      const mergedData = inventoryData?.map(item => ({
        ...item,
        profiles: profilesData?.find(p => p.user_id === item.user_id)
      }));

      setInventory(mergedData as any || []);
    } catch (error: any) {
      toast.error("Failed to load inventory");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading inventory...</div>;
  }

  return (
    <div className="p-8">
      <Card>
        <CardHeader>
          <CardTitle>Supplier Inventory</CardTitle>
        </CardHeader>
        <CardContent>
          {inventory.length === 0 ? (
            <p className="text-muted-foreground">No inventory items found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Product Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Quantity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.profiles?.company_name || "Unknown"}</TableCell>
                    <TableCell>{item.product_name}</TableCell>
                    <TableCell>{item.product_description || "-"}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
