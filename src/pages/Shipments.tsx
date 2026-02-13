import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNotification } from "@/hooks/useNotification";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Package, Plus, Calendar, FileText, Copy } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

interface Product {
  category: string;
  quantity: number;
  unit_price: number;
  condition_on_arrival?: string;
  discrepancy_notes?: string;
}

interface Shipment {
  id: string;
  tracking_id: string;
  po_number: string;
  departure_date: string;
  carrier_name: string;
  products: Product[];
  status: string;
  created_at: string;
  condition_on_arrival: string | null;
  discrepancy_notes: string | null;
  received_at: string | null;
}

export default function Shipments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const { showNotification } = useNotification();

  useEffect(() => {
    if (user) {
      fetchShipments();
    }
  }, [user]);

  const fetchShipments = async () => {
    try {
      const { data, error } = await supabase
        .from("shipments")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setShipments((data || []) as unknown as Shipment[]);
    } catch (error: any) {
      console.error("Error fetching shipments:", error);
      toast.error("Failed to load shipments");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-500/10 text-green-700 dark:text-green-400";
      case "in_transit":
        return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
      case "pending":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      default:
        return "bg-gray-500/10 text-gray-700 dark:text-gray-400";
    }
  };

  const getStatusLabel = (status: string) => {
    return status.replace("_", " ").toUpperCase();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Package className="h-12 w-12 animate-pulse mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading shipments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold">My Shipments</h1>
              <p className="text-muted-foreground mt-1">Track and manage your shipments</p>
            </div>
            <Button onClick={() => navigate("/create-shipment")} className="gap-2">
              <Plus className="h-4 w-4" />
              New Shipment
            </Button>
          </div>

          {shipments.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent className="pt-6">
                <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No shipments yet</h3>
                <p className="text-muted-foreground mb-6">Create your first shipment to get started</p>
                <Button onClick={() => navigate("/create-shipment")} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Shipment
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {shipments.map((shipment) => (
                <Card key={shipment.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-4 flex-1">
                        <div className="p-3 bg-primary/10 rounded-lg h-fit">
                          <Package className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1 space-y-3">
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                                <div>
                                  <span className="text-muted-foreground">PO Number:</span>
                                  <span className="ml-2 font-medium">{shipment.po_number}</span>
                                </div>
                                <div className="flex items-center">
                                  <span className="text-muted-foreground">Tracking ID:</span>
                                  <span className="ml-2 font-medium">{shipment.tracking_id}</span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 ml-1"
                                    onClick={async () => {
                                      await navigator.clipboard.writeText(shipment.tracking_id);
                                      showNotification("Tracking ID copied to clipboard", "success");
                                    }}
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Carrier:</span>
                                  <span className="ml-2 font-medium">{shipment.carrier_name}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Departure:</span>
                                  <span className="ml-2 font-medium">
                                    {format(new Date(shipment.departure_date), "MMM dd, yyyy")}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                <span>Created {format(new Date(shipment.created_at), "MMM dd, yyyy 'at' HH:mm")}</span>
                              </div>
                            </div>
                            <Badge className={getStatusColor(shipment.status)}>
                              {getStatusLabel(shipment.status)}
                            </Badge>
                          </div>
                          
                          {shipment.products && shipment.products.length > 0 && (
                            <div className="border-t pt-3">
                              <p className="text-sm font-medium mb-2">Products:</p>
                              <div className="space-y-2">
                                {shipment.products.map((product, idx) => (
                                  <div key={idx} className="bg-muted/30 p-3 rounded">
                                    <div className="flex items-center gap-4 text-sm">
                                      <span className="font-medium text-foreground">{product.category}</span>
                                      <span className="text-muted-foreground">Qty: {product.quantity}</span>
                                      <span className="text-muted-foreground">Unit Price: ${product.unit_price.toFixed(2)}</span>
                                    </div>
                                    {product.condition_on_arrival && (
                                      <div className="mt-2 pt-2 border-t space-y-1 text-xs">
                                        <p>
                                          <span className="text-muted-foreground">Condition:</span>
                                          <span className="ml-2 font-medium">{product.condition_on_arrival}</span>
                                        </p>
                                        {product.discrepancy_notes && (
                                          <p>
                                            <span className="text-muted-foreground">Notes:</span>
                                            <span className="ml-2">{product.discrepancy_notes}</span>
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {shipment.received_at && (
                            <div className="border-t pt-3 bg-green-50 dark:bg-green-950/20 -mx-6 -mb-6 px-6 pb-6 mt-3 rounded-b-lg">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                                  Received on {format(new Date(shipment.received_at), "MMM dd, yyyy 'at' HH:mm")}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
  );
}
