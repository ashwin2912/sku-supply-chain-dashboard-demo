import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNotification } from "@/hooks/useNotification";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { Pencil, Copy } from "lucide-react";

interface Order {
  id: string;
  customer_name: string;
  customer_address: string;
  products: any;
  status: string;
  tracking_id: string | null;
  shipped_date: string | null;
  shipped_through: string | null;
  created_at: string;
  profiles?: {
    company_name: string;
  };
}

export default function WarehouseOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [trackingId, setTrackingId] = useState("");
  const [shippedDate, setShippedDate] = useState("");
  const [shippedThrough, setShippedThrough] = useState("");
  const { showNotification } = useNotification();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      // Fetch profiles for company names
      const userIds = [...new Set(ordersData?.map(order => order.user_id) || [])];
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, company_name")
        .in("user_id", userIds);

      // Merge the data
      const mergedData = ordersData?.map(order => ({
        ...order,
        profiles: profilesData?.find(p => p.user_id === order.user_id)
      }));

      setOrders(mergedData as any || []);
    } catch (error: any) {
      toast.error("Failed to load orders");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (order: Order) => {
    setEditingOrder(order);
    setTrackingId(order.tracking_id || "");
    setShippedDate(order.shipped_date || "");
    setShippedThrough(order.shipped_through || "");
  };

  const handleUpdateShipping = async () => {
    if (!editingOrder) return;

    try {
      const { error } = await supabase
        .from("orders")
        .update({
          tracking_id: trackingId,
          shipped_date: shippedDate || null,
          shipped_through: shippedThrough,
          status: trackingId ? "shipped" : "pending"
        })
        .eq("id", editingOrder.id);

      if (error) throw error;

      toast.success("Shipping information updated successfully");
      setEditingOrder(null);
      fetchOrders();
    } catch (error: any) {
      toast.error("Failed to update shipping information");
      console.error("Error:", error);
    }
  };

  if (loading) {
    return <div className="p-8">Loading orders...</div>;
  }

  return (
    <div className="p-8">
      <Card>
        <CardHeader>
          <CardTitle>Supplier Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-muted-foreground">No orders found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tracking ID</TableHead>
                  <TableHead>Shipped Date</TableHead>
                  <TableHead>Shipped Through</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>{order.profiles?.company_name || "Unknown"}</TableCell>
                    <TableCell>{order.customer_name}</TableCell>
                    <TableCell>{order.customer_address}</TableCell>
                    <TableCell>
                      {Array.isArray(order.products) 
                        ? order.products.map((p: any) => `${p.product_name} (${p.quantity})`).join(", ")
                        : "-"}
                    </TableCell>
                    <TableCell className="capitalize">{order.status}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{order.tracking_id || "-"}</span>
                        {order.tracking_id && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={async () => {
                              await navigator.clipboard.writeText(order.tracking_id || "");
                              showNotification("Tracking ID copied to clipboard", "success");
                            }}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {order.shipped_date ? format(new Date(order.shipped_date), "PP") : "-"}
                    </TableCell>
                    <TableCell>{order.shipped_through || "-"}</TableCell>
                    <TableCell>{format(new Date(order.created_at), "PP")}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditClick(order)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editingOrder} onOpenChange={() => setEditingOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Shipping Information</DialogTitle>
            <DialogDescription>
              Enter tracking details for the order
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="trackingId">Tracking ID</Label>
              <Input
                id="trackingId"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                placeholder="Enter tracking ID"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="shippedDate">Shipped Date</Label>
              <Input
                id="shippedDate"
                type="date"
                value={shippedDate}
                onChange={(e) => setShippedDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="shippedThrough">Shipped Through</Label>
              <Input
                id="shippedThrough"
                value={shippedThrough}
                onChange={(e) => setShippedThrough(e.target.value)}
                placeholder="e.g., FedEx, UPS, DHL"
              />
            </div>

            <Button onClick={handleUpdateShipping} className="w-full">
              Update Shipping Info
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
