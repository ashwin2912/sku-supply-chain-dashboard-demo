import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SupplierLayout } from "@/components/SupplierLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Warehouse,
  MapPin,
  Phone,
  Mail,
  Package,
  ArrowLeft,
  User,
  SquareStack,
  Building2,
  Calendar,
  Plus,
  Truck,
} from "lucide-react";
import { format } from "date-fns";

interface WarehouseInfo {
  id: string;
  name: string;
  address: string;
  contact_number: string;
  email: string;
  facility_lead: string | null;
  storage_size_sqft: number | null;
  allocated_storage_sqft: number | null;
}

interface InventoryItem {
  id: string;
  product_name: string;
  product_description: string | null;
  quantity: number;
  created_at: string;
  updated_at: string;
}

export default function WarehouseDetail() {
  const { warehouseId } = useParams<{ warehouseId: string }>();
  const navigate = useNavigate();
  const [warehouse, setWarehouse] = useState<WarehouseInfo | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (warehouseId) {
      fetchWarehouseData();
    }
  }, [warehouseId]);

  const fetchWarehouseData = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("Please log in to view warehouse details");
        return;
      }

      // Fetch warehouse info with allocation for this supplier
      const { data: warehouseAssignment, error: warehouseError } = await (
        supabase as any
      )
        .from("supplier_warehouses")
        .select(
          `
          allocated_storage_sqft,
          warehouses:warehouse_id (
            id,
            name,
            address,
            contact_number,
            email,
            facility_lead,
            storage_size_sqft
          )
        `,
        )
        .eq("user_id", user.id)
        .eq("warehouse_id", warehouseId)
        .maybeSingle();

      if (warehouseError) throw warehouseError;

      if (!warehouseAssignment || !warehouseAssignment.warehouses) {
        toast.error("Warehouse not found or not assigned to you");
        navigate("/warehouses");
        return;
      }

      setWarehouse({
        ...warehouseAssignment.warehouses,
        allocated_storage_sqft: warehouseAssignment.allocated_storage_sqft,
      });

      // Fetch inventory for this warehouse
      const { data: inventoryData, error: inventoryError } = await supabase
        .from("inventory")
        .select("*")
        .eq("user_id", user.id)
        .eq("warehouse_id", warehouseId)
        .order("product_name", { ascending: true });

      if (inventoryError) throw inventoryError;

      setInventory(inventoryData || []);
    } catch (error) {
      console.error("Error fetching warehouse data:", error);
      toast.error("Failed to load warehouse details");
    } finally {
      setLoading(false);
    }
  };

  const getTotalUnits = () => {
    return inventory.reduce((sum, item) => sum + item.quantity, 0);
  };

  if (loading) {
    return (
      <SupplierLayout>
        <div className="p-6 space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10" />
            <div>
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-48 mt-2" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-64" />
        </div>
      </SupplierLayout>
    );
  }

  if (!warehouse) {
    return (
      <SupplierLayout>
        <div className="p-6">
          <Card>
            <CardContent className="py-12 text-center">
              <Warehouse className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Warehouse not found</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => navigate("/warehouses")}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Warehouses
              </Button>
            </CardContent>
          </Card>
        </div>
      </SupplierLayout>
    );
  }

  return (
    <SupplierLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/warehouses")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <Warehouse className="h-7 w-7 text-primary" />
                {warehouse.name}
              </h1>
              <p className="text-muted-foreground flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {warehouse.address}
              </p>
            </div>
          </div>
          <Button
            onClick={() =>
              navigate(`/create-shipment?warehouse=${warehouseId}`)
            }
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Create Shipment
          </Button>
        </div>

        {/* Warehouse Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Warehouse Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">
                    Contact Number
                  </p>
                  <p className="font-medium">{warehouse.contact_number}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{warehouse.email}</p>
                </div>
              </div>
              {warehouse.facility_lead && (
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Facility Lead
                    </p>
                    <p className="font-medium">{warehouse.facility_lead}</p>
                  </div>
                </div>
              )}
              {warehouse.storage_size_sqft && (
                <div className="flex items-start gap-3">
                  <SquareStack className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Total Facility Size
                    </p>
                    <p className="font-medium">
                      {warehouse.storage_size_sqft.toLocaleString()} sq ft
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Storage Allocation & Inventory Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Your Allocated Storage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">
                {warehouse.allocated_storage_sqft?.toLocaleString() || "N/A"}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  sq ft
                </span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Products Stored
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">
                {inventory.length}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Units
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">
                {getTotalUnits().toLocaleString()}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Inventory List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Inventory at this Warehouse
            </CardTitle>
            <CardDescription>
              Products currently stored at {warehouse.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {inventory.length === 0 ? (
              <div className="py-12 text-center">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  No inventory at this warehouse yet
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Inventory will appear here when shipments are received
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Table Header */}
                <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 bg-muted/50 rounded-lg text-sm font-medium text-muted-foreground">
                  <div className="col-span-4">Product Name</div>
                  <div className="col-span-4">Description</div>
                  <div className="col-span-2 text-right">Quantity</div>
                  <div className="col-span-2 text-right">Last Updated</div>
                </div>

                {/* Table Rows */}
                {inventory.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 px-4 py-4 border rounded-lg hover:bg-muted/30 transition-colors"
                  >
                    <div className="col-span-4">
                      <p className="font-medium">{item.product_name}</p>
                      <p className="text-sm text-muted-foreground md:hidden">
                        {item.product_description || "No description"}
                      </p>
                    </div>
                    <div className="hidden md:block col-span-4 text-muted-foreground">
                      {item.product_description || "No description"}
                    </div>
                    <div className="col-span-2 text-right">
                      <Badge variant="secondary" className="text-lg px-3 py-1">
                        {item.quantity.toLocaleString()}
                      </Badge>
                    </div>
                    <div className="col-span-2 text-right text-sm text-muted-foreground flex items-center justify-end gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(item.updated_at), "MMM d, yyyy")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SupplierLayout>
  );
}
