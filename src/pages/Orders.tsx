import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SupplierLayout } from "@/components/SupplierLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useNotification } from "@/hooks/useNotification";
import { Plus, Package, User, MapPin, Calendar, Copy, Store } from "lucide-react";
import { format } from "date-fns";
import { StatusBadge } from "@/components/ui/status-badge";

interface Order {
  id: string;
  customer_name: string;
  customer_address: string;
  products: Array<{ product_name?: string; name?: string; quantity: number }>;
  status: string;
  tracking_id: string | null;
  shipped_date: string | null;
  shipped_through: string | null;
  source: string | null;
  source_store_name: string | null;
  created_at: string;
}

interface InventoryItem {
  id: string;
  product_name: string;
  quantity: number;
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { showNotification } = useNotification();

  // Form state
  const [customerName, setCustomerName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState("");
  const [orderProducts, setOrderProducts] = useState<Array<{ product_name: string; quantity: number }>>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("Please log in to view orders");
        return;
      }

      // Fetch warehouse info from junction table
      const { data: warehouseAssignments } = await (supabase as any)
        .from("supplier_warehouses")
        .select("warehouse_id")
        .eq("user_id", user.id)
        .limit(1);

      if (warehouseAssignments && warehouseAssignments.length > 0) {
        setWarehouseId(warehouseAssignments[0].warehouse_id);
      }

      // Fetch inventory
      const { data: inventoryData } = await supabase
        .from("inventory")
        .select("id, product_name, quantity")
        .eq("user_id", user.id)
        .gt("quantity", 0);

      console.log("Loaded inventory:", inventoryData);
      setInventory(inventoryData || []);

      // Fetch orders
      const { data: ordersData, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setOrders((ordersData || []).map(order => ({
        ...order,
        products: order.products as unknown as Array<{ product_name?: string; name?: string; quantity: number }>
      })));
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const addProductToOrder = () => {
    console.log("Add product clicked", { selectedProduct, quantity, inventory });
    
    if (!selectedProduct || !quantity || parseInt(quantity) <= 0) {
      console.log("Validation failed:", { selectedProduct, quantity });
      toast.error("Please select a product and enter a valid quantity");
      return;
    }

    const inventoryItem = inventory.find(item => item.product_name === selectedProduct);
    if (!inventoryItem) {
      console.log("Product not found in inventory");
      toast.error("Product not found in inventory");
      return;
    }

    if (parseInt(quantity) > inventoryItem.quantity) {
      console.log(`Insufficient quantity. Requested: ${quantity}, Available: ${inventoryItem.quantity}`);
      toast.error(`Only ${inventoryItem.quantity} units available`);
      return;
    }

    console.log("Adding product to order:", { product_name: selectedProduct, quantity: parseInt(quantity) });
    setOrderProducts([...orderProducts, { product_name: selectedProduct, quantity: parseInt(quantity) }]);
    setSelectedProduct("");
    setQuantity("");
  };

  const removeProductFromOrder = (index: number) => {
    setOrderProducts(orderProducts.filter((_, i) => i !== index));
  };

  const createOrder = async () => {
    console.log("Create order button clicked");
    console.log("Form state:", { customerName, customerAddress, orderProducts, warehouseId });
    
    if (!customerName || !customerAddress) {
      console.log("Validation failed: Missing customer details");
      toast.error("Please fill in all customer details");
      return;
    }

    if (orderProducts.length === 0) {
      console.log("Validation failed: No products");
      toast.error("Please add at least one product to the order");
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log("No user found");
        toast.error("Please log in to create an order");
        return;
      }

      console.log("Creating order with:", { orderProducts, customerName, customerAddress, warehouseId });

      // First, verify all products have sufficient inventory
      for (const product of orderProducts) {
        const inventoryItem = inventory.find(item => item.product_name === product.product_name);
        if (!inventoryItem || inventoryItem.quantity < product.quantity) {
          toast.error(`Insufficient inventory for ${product.product_name}`);
          return;
        }
      }

      // Create the order
      const { data: orderData, error: orderError } = await supabase.from("orders").insert({
        user_id: user.id,
        warehouse_id: warehouseId,
        customer_name: customerName,
        customer_address: customerAddress,
        products: orderProducts,
        status: "pending"
      }).select();

      if (orderError) {
        console.error("Order creation error:", orderError);
        throw orderError;
      }

      console.log("Order created successfully:", orderData);

      // Update inventory for each product
      for (const product of orderProducts) {
        const inventoryItem = inventory.find(item => item.product_name === product.product_name);
        if (inventoryItem) {
          const newQuantity = inventoryItem.quantity - product.quantity;
          
          const { error: updateError } = await supabase
            .from("inventory")
            .update({ quantity: newQuantity })
            .eq("id", inventoryItem.id);

          if (updateError) {
            console.error("Error updating inventory:", updateError);
            toast.error(`Failed to update inventory for ${product.product_name}`);
          } else {
            console.log(`Updated inventory for ${product.product_name} to ${newQuantity}`);
          }
        }
      }

      toast.success("Order created successfully");
      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error("Error creating order:", error);
      toast.error(error?.message || "Failed to create order");
    }
  };

  const resetForm = () => {
    setCustomerName("");
    setCustomerAddress("");
    setSelectedProduct("");
    setQuantity("");
    setOrderProducts([]);
  };

  return (
    <SupplierLayout>
      <div className="container mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Orders</h1>
            <p className="text-muted-foreground">Manage shipment orders to customers</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Order
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Order</DialogTitle>
                <DialogDescription>
                  Fill in the customer details and select products to create a new order.
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="customerName">Customer Name</Label>
                  <Input
                    id="customerName"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customerAddress">Customer Address</Label>
                  <Textarea
                    id="customerAddress"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Enter delivery address"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Add Products</Label>
                  <div className="flex gap-2">
                    <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {inventory.map((item) => (
                          <SelectItem key={item.id} value={item.product_name}>
                            {item.product_name} (Available: {item.quantity})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="Qty"
                      className="w-24"
                    />
                    
                    <Button type="button" onClick={addProductToOrder} variant="outline">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {orderProducts.length > 0 && (
                  <div className="space-y-2">
                    <Label>Order Items</Label>
                    <div className="border rounded-md p-3 space-y-2">
                      {orderProducts.map((product, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm">{product.product_name} - {product.quantity} units</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeProductFromOrder(index)}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Button type="button" onClick={createOrder} className="w-full" disabled={orderProducts.length === 0}>Create Order</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading orders...</div>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No orders yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Create your first order to ship products from the warehouse
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {orders.map((order) => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">Order #{order.id.slice(0, 8)}</CardTitle>
                      {order.source === 'shopify' && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 flex items-center gap-1">
                          <Store className="h-3 w-3" />
                          Shopify
                        </span>
                      )}
                    </div>
                    <span className="text-sm px-2 py-1 rounded-md bg-muted font-medium capitalize">
                      {order.status}
                    </span>
                  </div>
                  {order.source_store_name && (
                    <p className="text-xs text-muted-foreground">From: {order.source_store_name}</p>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-2">
                      <User className="h-4 w-4 mt-1 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Customer</p>
                        <p className="text-sm text-muted-foreground">{order.customer_name}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Address</p>
                        <p className="text-sm text-muted-foreground">{order.customer_address}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Calendar className="h-4 w-4 mt-1 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Created</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(order.created_at), "MMM dd, yyyy HH:mm")}
                        </p>
                      </div>
                    </div>

                      <div className="flex items-start gap-2">
                        <Package className="h-4 w-4 mt-1 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">Products</p>
                          <ul className="text-sm text-muted-foreground">
                            {order.products.map((product, idx) => (
                              <li key={idx}>
                                {product.product_name || product.name} - {product.quantity} units
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                  </div>

                  {(order.tracking_id || order.shipped_date || order.shipped_through) && (
                    <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                      {order.tracking_id && (
                        <div>
                          <p className="text-sm font-medium">Tracking ID</p>
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-muted-foreground">{order.tracking_id}</p>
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
                          </div>
                        </div>
                      )}
                      {order.shipped_date && (
                        <div>
                          <p className="text-sm font-medium">Shipped Date</p>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(order.shipped_date), "MMM dd, yyyy")}
                          </p>
                        </div>
                      )}
                      {order.shipped_through && (
                        <div>
                          <p className="text-sm font-medium">Shipped Through</p>
                          <p className="text-sm text-muted-foreground">{order.shipped_through}</p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SupplierLayout>
  );
}
