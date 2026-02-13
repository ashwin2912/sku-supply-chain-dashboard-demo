import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SupplierLayout } from "@/components/SupplierLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Package, Warehouse, MapPin, Phone, Mail, Building2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface InventoryItem {
  id: string;
  product_name: string;
  product_description: string | null;
  quantity: number;
  warehouse_id: string | null;
  created_at: string;
  updated_at: string;
}

interface WarehouseInfo {
  id: string;
  name: string;
  address: string;
  contact_number: string;
  email: string;
  storage_size_sqft?: number | null;
  allocated_storage_sqft?: number | null;
}

export default function Inventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [allInventory, setAllInventory] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseInfo[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("all");
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInventory();
  }, []);

  useEffect(() => {
    if (selectedWarehouseId === "all") {
      setInventory(allInventory);
      setSelectedWarehouse(null);
    } else {
      const filtered = allInventory.filter(item => item.warehouse_id === selectedWarehouseId);
      setInventory(filtered);
      const warehouse = warehouses.find(w => w.id === selectedWarehouseId);
      setSelectedWarehouse(warehouse || null);
    }
  }, [selectedWarehouseId, allInventory, warehouses]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("Please log in to view inventory");
        return;
      }

      // Fetch all warehouses assigned to this supplier
      const { data: warehouseAssignments } = await (supabase as any)
        .from("supplier_warehouses")
        .select(`
          warehouse_id,
          allocated_storage_sqft,
          warehouses:warehouse_id (
            id,
            name,
            address,
            contact_number,
            email,
            storage_size_sqft
          )
        `)
        .eq("user_id", user.id);

      if (warehouseAssignments && warehouseAssignments.length > 0) {
        const warehousesList = warehouseAssignments.map((item: any) => ({
          ...item.warehouses,
          allocated_storage_sqft: item.allocated_storage_sqft
        })).filter((w: any) => w.id) as WarehouseInfo[];
        setWarehouses(warehousesList);
        
        // Set first warehouse as default if only one
        if (warehousesList.length === 1) {
          setSelectedWarehouseId(warehousesList[0].id);
        }
      }

      // Fetch all inventory across all warehouses
      const { data, error } = await supabase
        .from("inventory")
        .select("*")
        .eq("user_id", user.id)
        .order("product_name", { ascending: true });

      if (error) throw error;

      setAllInventory(data || []);
      setInventory(data || []);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  const getTotalQuantity = () => {
    return allInventory.reduce((sum, item) => sum + item.quantity, 0);
  };

  const getUniqueSKUs = () => {
    const uniqueProducts = new Set(allInventory.map(item => item.product_name));
    return uniqueProducts.size;
  };

  return (
    <SupplierLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Inventory</h1>
          <p className="text-muted-foreground">Track your products across all warehouses</p>
        </div>

        {/* Overview Section */}
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Inventory Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    SKUs Onboarded
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{getUniqueSKUs()}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Unique products across all warehouses
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Units in Storage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{getTotalQuantity().toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total units across all warehouses
                  </p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Warehouse Selection */}
        {warehouses.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Warehouse className="h-5 w-5" />
                Select Warehouse
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="warehouse-select">View inventory by warehouse</Label>
                <Select value={selectedWarehouseId} onValueChange={setSelectedWarehouseId}>
                  <SelectTrigger id="warehouse-select" className="w-full">
                    <SelectValue placeholder="Select a warehouse" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Warehouses</SelectItem>
                    {warehouses.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Selected Warehouse Details */}
        {selectedWarehouse && selectedWarehouseId !== "all" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Warehouse Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Address</p>
                    <p className="font-medium">{selectedWarehouse.address}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Contact Number</p>
                    <p className="font-medium">{selectedWarehouse.contact_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="font-medium">{selectedWarehouse.email}</p>
                  </div>
                </div>
                {selectedWarehouse.storage_size_sqft && (
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Total Capacity</p>
                      <p className="font-medium">{selectedWarehouse.storage_size_sqft.toLocaleString()} sq ft</p>
                    </div>
                  </div>
                )}
                {selectedWarehouse.allocated_storage_sqft && (
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Your Allocated Storage</p>
                      <p className="font-medium">{selectedWarehouse.allocated_storage_sqft.toLocaleString()} sq ft</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Inventory Stats for Selected Warehouse */}
        {selectedWarehouseId !== "all" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Products in {selectedWarehouse?.name || "Warehouse"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{inventory.length}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Units in {selectedWarehouse?.name || "Warehouse"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {inventory.reduce((sum, item) => sum + item.quantity, 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading inventory...</div>
        ) : inventory.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No inventory items yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Inventory will be updated when warehouse receives your shipments
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inventory.map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{item.product_name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {item.product_description && (
                    <p className="text-sm text-muted-foreground">{item.product_description}</p>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm text-muted-foreground">Quantity:</span>
                    <span className="text-lg font-bold">{item.quantity}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SupplierLayout>
  );
}
