import { ArrowRight, Warehouse, Package } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const capacityStats = {
  used: 65,
  total: "2,500 sq ft",
};

interface WarehouseLocation {
  id: string;
  name: string;
  address: string;
}

interface InventoryStats {
  skusOnboarded: number;
  unitsInStorage: number;
  lowStockItems: number;
  reorderPending: number;
}

export function WarehousingOverviewCard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [warehouseLocations, setWarehouseLocations] = useState<WarehouseLocation[]>([]);
  const [avgDeliveryTime, setAvgDeliveryTime] = useState<string>("Calculating...");
  const [inventoryStats, setInventoryStats] = useState<InventoryStats>({
    skusOnboarded: 0,
    unitsInStorage: 0,
    lowStockItems: 0,
    reorderPending: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      try {
        // 1. Fetch Warehouses
        const { data: supplierWarehouses } = await supabase
          .from('supplier_warehouses')
          .select(`
            warehouse_id,
            warehouses (
              id,
              name,
              address
            )
          `)
          .eq('user_id', user.id);

        if (supplierWarehouses && supplierWarehouses.length > 0) {
          const locations = supplierWarehouses.map(item => ({
            id: item.warehouses?.id || '',
            name: item.warehouses?.name || 'Unknown Warehouse',
            address: item.warehouses?.address || 'No address provided'
          })).filter(loc => loc.id);

          setWarehouseLocations(locations);
        } else {
          // Fallback: Legacy profile check
          const { data: profileData } = await supabase
            .from('profiles')
            .select(`
              assigned_warehouse_id, 
              warehouses (
                id,
                name,
                address
              )
            `)
            .eq('user_id', user.id)
            .maybeSingle();

          if (profileData?.warehouses) {
            setWarehouseLocations([{
              id: profileData.warehouses.id,
              name: profileData.warehouses.name,
              address: profileData.warehouses.address
            }]);
          }
        }

        // 2. Fetch Inventory Stats
        const { data: inventoryData } = await supabase
          .from('inventory')
          .select('quantity')
          .eq('user_id', user.id);

        if (inventoryData) {
          const skus = inventoryData.length;
          const units = inventoryData.reduce((sum, item) => sum + (item.quantity || 0), 0);
          const lowStock = inventoryData.filter(item => (item.quantity || 0) < 20).length;

          setInventoryStats(prev => ({
            ...prev,
            skusOnboarded: skus,
            unitsInStorage: units,
            lowStockItems: lowStock
          }));
        }

        // 3. Fetch Shipments (Reorder Pending & Avg Time)
        const { data: shipmentData } = await supabase
          .from('shipments')
          .select('status, created_at, received_at')
          .eq('user_id', user.id);

        if (shipmentData) {
          // Reorder Pending Count
          // Note: 'in transit' check covers both 'in_transit' and 'in transit' forms
          const pendingCount = shipmentData.filter(s =>
            ['pending', 'confirmed', 'in_transit', 'in transit'].includes(s.status?.toLowerCase() || '')
          ).length;

          setInventoryStats(prev => ({
            ...prev,
            reorderPending: pendingCount
          }));

          // Average Delivery Time Calculation
          const deliveredShipments = shipmentData.filter(s =>
            s.received_at && s.created_at
          );

          if (deliveredShipments.length > 0) {
            const totalDays = deliveredShipments.reduce((sum, s) => {
              const start = new Date(s.created_at);
              const end = new Date(s.received_at!);
              // Calculate difference in milliseconds
              const diffTime = Math.abs(end.getTime() - start.getTime());
              // Convert to days (rounding up)
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              return sum + diffDays;
            }, 0);

            const avgVal = totalDays / deliveredShipments.length;
            const minDays = Math.floor(avgVal);
            const maxDays = Math.ceil(avgVal);

            // If calculated average is exactly an integer (e.g. 2.0), show "2 days average"
            // Otherwise show range like "1-2 days average"
            const displayString = minDays === maxDays
              ? `${minDays} day(s) average`
              : `${minDays}-${maxDays} day(s) average`;

            setAvgDeliveryTime(displayString);
          } else {
            setAvgDeliveryTime("Standard Delivery"); // Fallback if no history
          }
        }

      } catch (err) {
        console.error('Error loading dashboard data:', err);
      }
    };

    fetchData();
  }, [user]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Warehouse className="h-5 w-5 text-primary" />
          Warehousing Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Warehouse Locations */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Warehouse Locations</p>
          <div className="space-y-2">
            {warehouseLocations.length > 0 ? (
              warehouseLocations.map((location) => (
                <div
                  key={location.id}
                  className="flex items-center justify-between rounded-lg border bg-card p-3"
                >
                  <div className="flex items-center gap-2">
                    <Warehouse className="h-4 w-4 text-muted-foreground" />
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground text-sm">
                        {location.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {location.address}
                      </span>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {avgDeliveryTime}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground italic p-2">
                No warehouses assignments found.
              </div>
            )}
          </div>
          <Link
            to="/supplier-profile#warehouses"
            className="text-sm text-primary hover:underline inline-flex items-center gap-1"
          >
            View assigned warehouses in profile
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Inventory Summary */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Package className="h-4 w-4 text-muted-foreground" />
            Inventory Summary
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className="text-lg font-semibold text-foreground">{inventoryStats.skusOnboarded}</p>
              <p className="text-xs text-muted-foreground">SKUs Onboarded</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className="text-lg font-semibold text-foreground">{inventoryStats.unitsInStorage.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Units in Storage</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className={`text-lg font-semibold ${inventoryStats.lowStockItems > 0 ? "text-[hsl(var(--warning))]" : "text-foreground"}`}>
                {inventoryStats.lowStockItems}
              </p>
              <p className="text-xs text-muted-foreground">Low Stock Items</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3 text-center">
              <p className="text-lg font-semibold text-foreground">{inventoryStats.reorderPending}</p>
              <p className="text-xs text-muted-foreground">Reorder Pending</p>
            </div>
          </div>
        </div>

        {/* Capacity Indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Storage Capacity</span>
            <span className="font-medium">{capacityStats.used}% used</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${capacityStats.used}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground text-right">{capacityStats.total} total</p>
        </div>

        {/* CTAs */}
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/inventory")} className="flex-1 gap-2">
              View inventory
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => navigate("/shipments")} className="flex-1 gap-2">
              View shipments
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <Button onClick={() => navigate("/create-shipment")} className="w-full gap-2 h-11">
            Create shipment
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
