import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Package, Plus, Trash2, Warehouse, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Product {
  category: string;
  quantity: number;
  unit_price: number;
}

interface WarehouseInfo {
  id: string;
  name: string;
  address: string;
}

export default function CreateShipment() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedWarehouseId = searchParams.get("warehouse");

  const [loading, setLoading] = useState(false);
  const [warehousesLoading, setWarehousesLoading] = useState(true);
  const [warehouses, setWarehouses] = useState<WarehouseInfo[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(
    preselectedWarehouseId || "",
  );
  const [trackingId, setTrackingId] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [carrierName, setCarrierName] = useState("");
  const [products, setProducts] = useState<Product[]>([
    { category: "", quantity: 0, unit_price: 0 },
  ]);

  useEffect(() => {
    fetchWarehouses();
  }, [user]);

  useEffect(() => {
    if (preselectedWarehouseId && warehouses.length > 0) {
      setSelectedWarehouseId(preselectedWarehouseId);
    }
  }, [preselectedWarehouseId, warehouses]);

  const fetchWarehouses = async () => {
    if (!user) return;

    try {
      setWarehousesLoading(true);
      const { data: warehouseAssignments, error } = await (supabase as any)
        .from("supplier_warehouses")
        .select(
          `
          warehouse_id,
          warehouses:warehouse_id (
            id,
            name,
            address
          )
        `,
        )
        .eq("user_id", user.id);

      if (error) throw error;

      const warehousesList = (warehouseAssignments || [])
        .map((item: any) => item.warehouses)
        .filter(Boolean) as WarehouseInfo[];

      setWarehouses(warehousesList);
    } catch (error) {
      console.error("Error fetching warehouses:", error);
    } finally {
      setWarehousesLoading(false);
    }
  };

  const selectedWarehouse = warehouses.find(
    (w) => w.id === selectedWarehouseId,
  );

  const handleAddProduct = () => {
    setProducts([...products, { category: "", quantity: 0, unit_price: 0 }]);
  };

  const handleRemoveProduct = (index: number) => {
    if (products.length > 1) {
      setProducts(products.filter((_, i) => i !== index));
    }
  };

  const handleProductChange = (
    index: number,
    field: keyof Product,
    value: string | number,
  ) => {
    const updatedProducts = [...products];
    updatedProducts[index] = { ...updatedProducts[index], [field]: value };
    setProducts(updatedProducts);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error("Please log in to create a shipment");
      return;
    }

    if (!selectedWarehouseId) {
      toast.error("Please select a destination warehouse");
      return;
    }

    if (!trackingId.trim() || !departureDate || !carrierName.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const hasEmptyProduct = products.some(
      (p) => !p.category.trim() || p.quantity <= 0 || p.unit_price <= 0,
    );
    if (hasEmptyProduct) {
      toast.error("Please complete all product details");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("shipments").insert([
        {
          user_id: user.id,
          warehouse_id: selectedWarehouseId,
          tracking_id: trackingId.trim(),
          departure_date: departureDate,
          carrier_name: carrierName.trim(),
          products: products as any,
          status: "in transit",
        },
      ]);

      if (error) throw error;

      toast.success("Shipment created successfully!");
      // Navigate back to the warehouse page if we came from there, otherwise to shipments
      if (preselectedWarehouseId) {
        navigate(`/warehouses/${preselectedWarehouseId}`);
      } else {
        navigate("/shipments");
      }
    } catch (error: any) {
      console.error("Error creating shipment:", error);
      toast.error(error.message || "Failed to create shipment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>Create New Shipment</CardTitle>
                <CardDescription>
                  Enter shipment details - PO Number will be auto-generated
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Destination Warehouse */}
              <div className="space-y-2">
                <Label htmlFor="warehouse">Destination Warehouse *</Label>
                {selectedWarehouse && preselectedWarehouseId ? (
                  <div className="flex items-center gap-3 p-4 border rounded-lg bg-primary/5 border-primary/20">
                    <Warehouse className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium">{selectedWarehouse.name}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {selectedWarehouse.address}
                      </p>
                    </div>
                    <Badge variant="secondary">Selected</Badge>
                  </div>
                ) : (
                  <Select
                    value={selectedWarehouseId}
                    onValueChange={setSelectedWarehouseId}
                    disabled={warehousesLoading}
                  >
                    <SelectTrigger id="warehouse">
                      <SelectValue
                        placeholder={
                          warehousesLoading
                            ? "Loading warehouses..."
                            : "Select a warehouse"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {warehouses.map((warehouse) => (
                        <SelectItem key={warehouse.id} value={warehouse.id}>
                          <div className="flex items-center gap-2">
                            <Warehouse className="h-4 w-4" />
                            <span>{warehouse.name}</span>
                            <span className="text-muted-foreground">
                              - {warehouse.address}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Shipment Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="trackingId">Tracking ID *</Label>
                  <Input
                    id="trackingId"
                    placeholder="e.g., ABC1234ZXSGSG"
                    value={trackingId}
                    onChange={(e) => setTrackingId(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="carrierName">Carrier Name *</Label>
                  <Input
                    id="carrierName"
                    placeholder="e.g., FEDEX"
                    value={carrierName}
                    onChange={(e) => setCarrierName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="departureDate">Departure Date *</Label>
                  <Input
                    id="departureDate"
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Products Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base">Product Details *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddProduct}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </div>

                <div className="space-y-3">
                  {products.map((product, index) => (
                    <div
                      key={index}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-muted-foreground">
                          Product {index + 1}
                        </span>
                        {products.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveProduct(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor={`category-${index}`}>
                            Product Category
                          </Label>
                          <Input
                            id={`category-${index}`}
                            placeholder="e.g., Tshirt"
                            value={product.category}
                            onChange={(e) =>
                              handleProductChange(
                                index,
                                "category",
                                e.target.value,
                              )
                            }
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`quantity-${index}`}>
                            Quantity Order
                          </Label>
                          <Input
                            id={`quantity-${index}`}
                            type="number"
                            min="1"
                            placeholder="e.g., 100"
                            value={product.quantity || ""}
                            onChange={(e) =>
                              handleProductChange(
                                index,
                                "quantity",
                                parseInt(e.target.value) || 0,
                              )
                            }
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`price-${index}`}>Unit Price</Label>
                          <Input
                            id={`price-${index}`}
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="e.g., 25.00"
                            value={product.unit_price || ""}
                            onChange={(e) =>
                              handleProductChange(
                                index,
                                "unit_price",
                                parseFloat(e.target.value) || 0,
                              )
                            }
                            required
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? "Creating..." : "Create Shipment"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/shipments")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
