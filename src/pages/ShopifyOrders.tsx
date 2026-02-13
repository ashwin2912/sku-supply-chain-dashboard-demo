import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Package, ShoppingCart } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Database } from "@/integrations/supabase/types";

type ShopifyOrder = Database["public"]["Tables"]["shopify_orders"]["Row"];

export default function ShopifyOrders() {
  const [orders, setOrders] = useState<ShopifyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<ShopifyOrder | null>(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from("shopify_orders")
        .select("*")
        .order("shopify_created_at", { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error("Error fetching Shopify orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const getFinancialStatusColor = (status: string) => {
    const statusColors: Record<string, string> = {
      paid: "bg-green-500",
      pending: "bg-yellow-500",
      refunded: "bg-red-500",
      partially_refunded: "bg-orange-500",
      voided: "bg-gray-500",
    };
    return statusColors[status] || "bg-gray-500";
  };

  const getFulfillmentStatusColor = (status: string | null) => {
    const statusColors: Record<string, string> = {
      fulfilled: "bg-green-500",
      partial: "bg-yellow-500",
      unfulfilled: "bg-gray-500",
    };
    return statusColors[status || "unfulfilled"] || "bg-gray-500";
  };

  const getLineItems = (lineItems: any): any[] => {
    if (!lineItems) return [];
    if (Array.isArray(lineItems)) return lineItems;
    return [];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingCart className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Shopify Orders</h1>
        </div>
        <p className="text-muted-foreground">
          View and manage orders synced from Shopify
        </p>
      </div>

      {orders.length === 0 ? (
        <Card className="p-12 text-center">
          <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
          <p className="text-muted-foreground">
            Orders will appear here when received from Shopify webhooks
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Financial</TableHead>
                <TableHead>Fulfillment</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelectedOrder(order)}
                >
                  <TableCell className="font-medium">
                    {order.order_number}
                  </TableCell>
                  <TableCell>{order.customer_name || "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {order.email || "—"}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {order.currency} {order.total_price?.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={getFinancialStatusColor(order.financial_status)}
                    >
                      {order.financial_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={getFulfillmentStatusColor(order.fulfillment_status)}
                    >
                      {order.fulfillment_status || "unfulfilled"}
                    </Badge>
                  </TableCell>
                  <TableCell>{getLineItems(order.line_items).length}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {order.shopify_created_at
                      ? formatDistanceToNow(new Date(order.shopify_created_at), {
                          addSuffix: true,
                        })
                      : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order Details - {selectedOrder?.order_number}</DialogTitle>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-6">
              {/* Customer Info */}
              <div>
                <h3 className="font-semibold mb-3">Customer Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Name:</span>
                    <p className="font-medium">{selectedOrder.customer_name || "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Email:</span>
                    <p className="font-medium">{selectedOrder.email || "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Phone:</span>
                    <p className="font-medium">{selectedOrder.customer_phone || "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Shop:</span>
                    <p className="font-medium">{selectedOrder.shop_domain}</p>
                  </div>
                </div>
              </div>

              {/* Order Status */}
              <div>
                <h3 className="font-semibold mb-3">Order Status</h3>
                <div className="flex gap-4">
                  <div>
                    <span className="text-muted-foreground text-sm">Financial:</span>
                    <Badge className={getFinancialStatusColor(selectedOrder.financial_status)}>
                      {selectedOrder.financial_status}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-sm">Fulfillment:</span>
                    <Badge className={getFulfillmentStatusColor(selectedOrder.fulfillment_status || "unfulfilled")}>
                      {selectedOrder.fulfillment_status || "unfulfilled"}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Line Items */}
              <div>
                <h3 className="font-semibold mb-3">Items</h3>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getLineItems(selectedOrder.line_items).map((item: any, index: number) => (
                        <TableRow key={index}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{item.name || item.title}</p>
                              {item.variant_title && (
                                <p className="text-sm text-muted-foreground">
                                  {item.variant_title}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>
                            {selectedOrder.currency} {parseFloat(item.price).toFixed(2)}
                          </TableCell>
                          <TableCell className="font-semibold">
                            {selectedOrder.currency}{" "}
                            {(item.quantity * parseFloat(item.price)).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Pricing Summary */}
              <div>
                <h3 className="font-semibold mb-3">Pricing Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span>
                      {selectedOrder.currency} {selectedOrder.subtotal_price?.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax:</span>
                    <span>
                      {selectedOrder.currency} {selectedOrder.total_tax?.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-base pt-2 border-t">
                    <span>Total:</span>
                    <span>
                      {selectedOrder.currency} {selectedOrder.total_price?.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Addresses */}
              {(selectedOrder.shipping_address || selectedOrder.billing_address) && (
                <div className="grid grid-cols-2 gap-4">
                  {selectedOrder.shipping_address && typeof selectedOrder.shipping_address === 'object' && (
                    <div>
                      <h3 className="font-semibold mb-2">Shipping Address</h3>
                      <div className="text-sm text-muted-foreground">
                        <p>{(selectedOrder.shipping_address as any).name}</p>
                        <p>{(selectedOrder.shipping_address as any).address1}</p>
                        {(selectedOrder.shipping_address as any).address2 && (
                          <p>{(selectedOrder.shipping_address as any).address2}</p>
                        )}
                        <p>
                          {(selectedOrder.shipping_address as any).city},{" "}
                          {(selectedOrder.shipping_address as any).province}{" "}
                          {(selectedOrder.shipping_address as any).zip}
                        </p>
                        <p>{(selectedOrder.shipping_address as any).country}</p>
                      </div>
                    </div>
                  )}
                  
                  {selectedOrder.billing_address && typeof selectedOrder.billing_address === 'object' && (
                    <div>
                      <h3 className="font-semibold mb-2">Billing Address</h3>
                      <div className="text-sm text-muted-foreground">
                        <p>{(selectedOrder.billing_address as any).name}</p>
                        <p>{(selectedOrder.billing_address as any).address1}</p>
                        {(selectedOrder.billing_address as any).address2 && (
                          <p>{(selectedOrder.billing_address as any).address2}</p>
                        )}
                        <p>
                          {(selectedOrder.billing_address as any).city},{" "}
                          {(selectedOrder.billing_address as any).province}{" "}
                          {(selectedOrder.billing_address as any).zip}
                        </p>
                        <p>{(selectedOrder.billing_address as any).country}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Timestamps */}
              <div className="text-sm text-muted-foreground pt-4 border-t">
                <p>
                  Created:{" "}
                  {selectedOrder.shopify_created_at
                    ? new Date(selectedOrder.shopify_created_at).toLocaleString()
                    : "—"}
                </p>
                <p>
                  Last Updated:{" "}
                  {selectedOrder.shopify_updated_at
                    ? new Date(selectedOrder.shopify_updated_at).toLocaleString()
                    : "—"}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
