import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useNotification } from "@/hooks/useNotification";
import { Package, CheckCircle, Copy } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";

interface Product {
  category: string;
  quantity: number;
  unit_price: number;
  condition_on_arrival?: string;
  discrepancy_notes?: string;
}

interface Shipment {
  id: string;
  po_number: string;
  tracking_id: string;
  status: string;
  carrier_name: string | null;
  departure_date: string | null;
  products: Product[];
  created_at: string;
  received_at: string | null;
  condition_on_arrival: string | null;
  discrepancy_notes: string | null;
  user_id: string;
}

interface SupplierInfo {
  company_name: string | null;
  contact_person: string | null;
}

export default function WarehouseShipments() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [suppliers, setSuppliers] = useState<Record<string, SupplierInfo>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [productConditions, setProductConditions] = useState<Record<number, string>>({});
  const [productNotes, setProductNotes] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentWarehouse, setCurrentWarehouse] = useState<{ id: string } | null>(null);
  const { showNotification } = useNotification();

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: warehouseData } = await supabase
        .from("warehouses")
        .select("*")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      if (!warehouseData) return;

      setCurrentWarehouse(warehouseData);

      // Fetch suppliers assigned to this warehouse using junction table
      const { data: supplierAssignments } = await (supabase as any)
        .from("supplier_warehouses")
        .select(`
          user_id,
          profiles:user_id (
            user_id,
            company_name,
            contact_person
          )
        `)
        .eq("warehouse_id", warehouseData.id);

      const supplierMap: Record<string, SupplierInfo> = {};
      supplierAssignments?.forEach((assignment: any) => {
        const profile = assignment.profiles;
        if (profile) {
          supplierMap[profile.user_id] = {
            company_name: profile.company_name,
            contact_person: profile.contact_person
          };
        }
      });
      setSuppliers(supplierMap);

      const { data: shipmentsData, error } = await supabase
        .from("shipments")
        .select("*")
        .in("user_id", Object.keys(supplierMap))
        .order("created_at", { ascending: false });

      if (error) throw error;
      setShipments((shipmentsData || []) as unknown as Shipment[]);
    } catch (error) {
      console.error("Error fetching shipments:", error);
      showNotification("Failed to fetch shipments", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkReceived = async () => {
    if (!selectedShipment) return;

    if (!currentWarehouse) {
      showNotification("Warehouse data not available", "error");
      return;
    }

    // Validate that all products have conditions set
    const allProductsHaveCondition = selectedShipment.products.every((_, idx) => 
      productConditions[idx] && productConditions[idx].trim() !== ""
    );

    if (!allProductsHaveCondition) {
      showNotification("Please set condition for all products", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Update products with their individual conditions and notes
      const updatedProducts = selectedShipment.products.map((product, idx) => ({
        ...product,
        condition_on_arrival: productConditions[idx],
        discrepancy_notes: productNotes[idx] || null
      }));

      const { error: updateError } = await supabase
        .from("shipments")
        .update({
          received_at: new Date().toISOString(),
          products: updatedProducts,
          received_by: user.id,
          status: "received"
        })
        .eq("id", selectedShipment.id);

      if (updateError) throw updateError;

      // Update inventory for each product
      for (const product of updatedProducts) {
        const { data: existingInventory } = await supabase
          .from("inventory")
          .select("*")
          .eq("user_id", selectedShipment.user_id)
          .eq("product_name", product.category)
          .maybeSingle();

        if (existingInventory) {
          await supabase
            .from("inventory")
            .update({
              quantity: existingInventory.quantity + product.quantity,
            })
            .eq("id", existingInventory.id);
        } else {
          // Get first assigned warehouse for this supplier
          const { data: warehouseAssignment } = await (supabase as any)
            .from("supplier_warehouses")
            .select("warehouse_id")
            .eq("user_id", selectedShipment.user_id)
            .eq("warehouse_id", currentWarehouse.id)
            .limit(1)
            .maybeSingle();

          await supabase.from("inventory").insert({
            user_id: selectedShipment.user_id,
            product_name: product.category,
            product_description: null,
            quantity: product.quantity,
            warehouse_id: warehouseAssignment?.warehouse_id || currentWarehouse.id,
          });
        }
      }

      // Send email notification
      const { error: emailError } = await supabase.functions.invoke("send-shipment-received-notification", {
        body: {
          shipment_id: selectedShipment.id,
          po_number: selectedShipment.po_number,
          tracking_id: selectedShipment.tracking_id,
          products: updatedProducts,
          supplier_user_id: selectedShipment.user_id
        }
      });

      if (emailError) {
        console.error("Email notification error:", emailError);
      }

      showNotification("Shipment marked as received and inventory updated", "success");
      setSelectedShipment(null);
      setProductConditions({});
      setProductNotes({});
      setIsDialogOpen(false);
      fetchShipments();
    } catch (error) {
      console.error("Error marking shipment as received:", error);
      showNotification("Failed to mark shipment as received", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading shipments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Supplier Shipments ({shipments.length})</h1>

      {shipments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No shipments found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {shipments.map((shipment) => (
            <Card key={shipment.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div>
                    <span className="text-lg">PO: {shipment.po_number}</span>
                    <p className="text-sm font-normal text-muted-foreground mt-1">
                      Supplier: {suppliers[shipment.user_id]?.company_name || "Unknown"}
                    </p>
                  </div>
                  <StatusBadge variant={shipment.status as any} />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Tracking ID</p>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{shipment.tracking_id}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={async () => {
                          await navigator.clipboard.writeText(shipment.tracking_id);
                          showNotification("Tracking ID copied to clipboard", "success");
                        }}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Carrier</p>
                    <p className="font-medium">{shipment.carrier_name || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Departure Date</p>
                    <p className="font-medium">{shipment.departure_date || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="font-medium">{new Date(shipment.created_at).toLocaleDateString()}</p>
                  </div>
                </div>

                {shipment.products && Array.isArray(shipment.products) && shipment.products.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium mb-2">Products</p>
                    <div className="space-y-2">
                      {shipment.products.map((product: Product, idx: number) => (
                        <div key={idx} className="bg-muted/50 p-3 rounded">
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">Category</p>
                              <p className="font-medium">{product.category}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Quantity</p>
                              <p className="font-medium">{product.quantity}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Unit Price</p>
                              <p className="font-medium">${product.unit_price.toFixed(2)}</p>
                            </div>
                          </div>
                          {product.condition_on_arrival && (
                            <div className="mt-2 pt-2 border-t space-y-1">
                              <p className="text-xs text-muted-foreground">
                                <strong>Condition:</strong> {product.condition_on_arrival}
                              </p>
                              {product.discrepancy_notes && (
                                <p className="text-xs text-muted-foreground">
                                  <strong>Notes:</strong> {product.discrepancy_notes}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {shipment.received_at ? (
                  <div className="bg-green-50 dark:bg-green-950/20 p-4 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Received on {new Date(shipment.received_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ) : (
                  <Dialog open={isDialogOpen && selectedShipment?.id === shipment.id} onOpenChange={(open) => {
                    setIsDialogOpen(open);
                    if (!open) {
                      setSelectedShipment(null);
                      setProductConditions({});
                      setProductNotes({});
                    }
                  }}>
                    <DialogTrigger asChild>
                      <Button onClick={() => {
                        setSelectedShipment(shipment);
                        setIsDialogOpen(true);
                      }}>
                        Mark as Received
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Mark Shipment as Received - PO: {shipment.po_number}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-6 mt-4">
                        <p className="text-sm text-muted-foreground">
                          Please inspect and record the condition for each product
                        </p>
                        
                        {shipment.products.map((product: Product, idx: number) => (
                          <Card key={idx} className="p-4">
                            <div className="space-y-4">
                              <div className="grid grid-cols-3 gap-4 pb-3 border-b">
                                <div>
                                  <p className="text-sm text-muted-foreground">Category</p>
                                  <p className="font-medium">{product.category}</p>
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Quantity</p>
                                  <p className="font-medium">{product.quantity}</p>
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Unit Price</p>
                                  <p className="font-medium">${product.unit_price.toFixed(2)}</p>
                                </div>
                              </div>

                              <div>
                                <Label htmlFor={`condition-${idx}`}>Condition on Arrival *</Label>
                                <Select 
                                  value={productConditions[idx] || ""} 
                                  onValueChange={(value) => setProductConditions({...productConditions, [idx]: value})}
                                >
                                  <SelectTrigger id={`condition-${idx}`}>
                                    <SelectValue placeholder="Select condition" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="OK">OK</SelectItem>
                                    <SelectItem value="Damaged">Damaged</SelectItem>
                                    <SelectItem value="Partial">Partial</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div>
                                <Label htmlFor={`notes-${idx}`}>Discrepancy Notes</Label>
                                <Textarea
                                  id={`notes-${idx}`}
                                  value={productNotes[idx] || ""}
                                  onChange={(e) => setProductNotes({...productNotes, [idx]: e.target.value})}
                                  placeholder="Any issues or notes about this product..."
                                  rows={2}
                                />
                              </div>
                            </div>
                          </Card>
                        ))}

                        <Button 
                          onClick={handleMarkReceived} 
                          disabled={isSubmitting}
                          className="w-full"
                        >
                          {isSubmitting ? "Submitting..." : "Confirm Receipt"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
