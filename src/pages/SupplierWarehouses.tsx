import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { toast } from "sonner";
import {
  Warehouse,
  MapPin,
  Phone,
  Mail,
  Package,
  ArrowRight,
  User,
  SquareStack,
} from "lucide-react";

interface WarehouseWithStats {
  id: string;
  name: string;
  address: string;
  contact_number: string;
  email: string;
  facility_lead: string | null;
  storage_size_sqft: number | null;
  allocated_storage_sqft: number | null;
  inventory_count: number;
  total_units: number;
}

export default function Warehouses() {
  const navigate = useNavigate();
  const [warehouses, setWarehouses] = useState<WarehouseWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("Please log in to view warehouses");
        return;
      }

      // Fetch all warehouses assigned to this supplier with allocation info
      const { data: warehouseAssignments, error: warehouseError } = await (
        supabase as any
      )
        .from("supplier_warehouses")
        .select(
          `
          warehouse_id,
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
        .eq("user_id", user.id);

      if (warehouseError) throw warehouseError;

      // Fetch inventory counts per warehouse
      const { data: inventoryData, error: inventoryError } = await supabase
        .from("inventory")
        .select("warehouse_id, quantity")
        .eq("user_id", user.id);

      if (inventoryError) throw inventoryError;

      // Calculate inventory stats per warehouse
      const inventoryByWarehouse: Record<
        string,
        { count: number; units: number }
      > = {};
      (inventoryData || []).forEach((item) => {
        if (item.warehouse_id) {
          if (!inventoryByWarehouse[item.warehouse_id]) {
            inventoryByWarehouse[item.warehouse_id] = { count: 0, units: 0 };
          }
          inventoryByWarehouse[item.warehouse_id].count += 1;
          inventoryByWarehouse[item.warehouse_id].units += item.quantity;
        }
      });

      // Combine warehouse data with stats
      const warehousesList = (warehouseAssignments || [])
        .map((item: any) => {
          if (!item.warehouses) return null;
          const warehouseId = item.warehouses.id;
          const stats = inventoryByWarehouse[warehouseId] || {
            count: 0,
            units: 0,
          };
          return {
            ...item.warehouses,
            allocated_storage_sqft: item.allocated_storage_sqft,
            inventory_count: stats.count,
            total_units: stats.units,
          };
        })
        .filter(Boolean) as WarehouseWithStats[];

      setWarehouses(warehousesList);
    } catch (error) {
      console.error("Error fetching warehouses:", error);
      toast.error("Failed to load warehouses");
    } finally {
      setLoading(false);
    }
  };

  const getTotalStats = () => {
    return warehouses.reduce(
      (acc, w) => ({
        totalWarehouses: acc.totalWarehouses + 1,
        totalProducts: acc.totalProducts + w.inventory_count,
        totalUnits: acc.totalUnits + w.total_units,
        totalAllocated: acc.totalAllocated + (w.allocated_storage_sqft || 0),
      }),
      {
        totalWarehouses: 0,
        totalProducts: 0,
        totalUnits: 0,
        totalAllocated: 0,
      },
    );
  };

  const stats = getTotalStats();

  return (
    <SupplierLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Warehouses</h1>
          <p className="text-muted-foreground">
            View and manage your assigned warehouse locations
          </p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Warehouse className="h-4 w-4" />
                Total Warehouses
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="text-3xl font-bold text-primary">
                  {stats.totalWarehouses}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="h-4 w-4" />
                Total Products
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="text-3xl font-bold text-primary">
                  {stats.totalProducts}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <SquareStack className="h-4 w-4" />
                Total Units
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="text-3xl font-bold text-primary">
                  {stats.totalUnits.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Total Allocated Space
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <p className="text-3xl font-bold text-primary">
                  {stats.totalAllocated.toLocaleString()}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    sq ft
                  </span>
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Warehouse List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-64" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : warehouses.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Warehouse className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                No warehouses assigned yet
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Complete your onboarding to get warehouse assignments
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {warehouses.map((warehouse) => (
              <Card
                key={warehouse.id}
                className="hover:border-primary/50 transition-colors"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Warehouse className="h-5 w-5 text-primary" />
                        {warehouse.name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-1">
                        <MapPin className="h-3 w-3" />
                        {warehouse.address}
                      </CardDescription>
                    </div>
                    {warehouse.allocated_storage_sqft && (
                      <Badge variant="secondary">
                        {warehouse.allocated_storage_sqft.toLocaleString()} sq
                        ft
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Contact Info */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{warehouse.contact_number}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate">{warehouse.email}</span>
                    </div>
                    {warehouse.facility_lead && (
                      <div className="flex items-center gap-2 col-span-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>Lead: {warehouse.facility_lead}</span>
                      </div>
                    )}
                  </div>

                  {/* Inventory Stats */}
                  <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                    <div className="flex-1 text-center">
                      <p className="text-2xl font-bold text-primary">
                        {warehouse.inventory_count}
                      </p>
                      <p className="text-xs text-muted-foreground">Products</p>
                    </div>
                    <div className="w-px h-10 bg-border" />
                    <div className="flex-1 text-center">
                      <p className="text-2xl font-bold text-primary">
                        {warehouse.total_units.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">Units</p>
                    </div>
                  </div>

                  {/* View Details Button */}
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => navigate(`/warehouses/${warehouse.id}`)}
                  >
                    View Warehouse Details
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SupplierLayout>
  );
}
