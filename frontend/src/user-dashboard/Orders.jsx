import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import useAuth from "../hooks/useAuth";
import SaleStatus from "../components/SaleStatus";
import { fetchOrders } from "../services/orderService";
import { cancelSale } from "../services/saleService";
import { formatPaise, formatPickup } from "../utils/format";

const SaleSection = ({ sale, onCancel }) => (
  <li className="border-t border-gray-200 pt-4">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className="font-semibold">
          {sale.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}
        </h3>
        <p className="text-gray-600">
          Sold by {sale.sellerName} for {formatPaise(sale.amount)}
        </p>
      </div>
      <SaleStatus status={sale.status} />
    </div>

    {sale.status === "Awaiting Handover" && (
      <>
        <p className="mt-3 text-gray-700">
          Pickup: {sale.pickup?.at ? formatPickup(sale.pickup) : "waiting for the seller to suggest a place and time"}
        </p>
        <div className="mt-3 bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-gray-700">Your handover code</p>
          <p className="text-3xl font-bold tracking-widest">{sale.handoverCode}</p>
          <p className="mt-1 text-sm text-gray-700">
            Check the item first, then tell the seller this code. It releases your payment, so never share it before you meet.
          </p>
        </div>
        <button onClick={() => onCancel(sale._id)} className="mt-3 text-red-700 underline">
          Cancel and request refund
        </button>
      </>
    )}
    {sale.status === "Cancelled" && (
      <p className="mt-2 text-gray-700">
        Cancelled by the {sale.cancelledBy}. A refund of {formatPaise(sale.amount)} is due.
      </p>
    )}
  </li>
);

const Orders = () => {
  const { auth } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setOrders((await fetchOrders(auth.token)).data);
      setError("");
    } catch {
      setError("Your orders could not be loaded. Please try again.");
    }
  }, [auth.token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (saleId) => {
    if (!window.confirm("Cancel this purchase? Only do this if you have not received the item.")) return;
    try {
      toast.success((await cancelSale(saleId, auth.token)).message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong. Please try again.");
    }
    await load();
  };

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-700">{error}</p>
        <button onClick={load} className="mt-3 text-blue-700 underline">Try again</button>
      </div>
    );
  }
  if (!orders) return <div className="text-center py-8">Loading orders...</div>;

  return (
    <div className="container mx-auto min-h-screen px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">My Orders</h1>
      {orders.length === 0 ? (
        <p className="text-gray-600">No orders yet.</p>
      ) : (
        <ul className="space-y-6">
          {orders.map((order) => (
            <li key={order._id} className="bg-white shadow-md rounded-lg p-4 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    {formatPaise(Math.round(order.total * 100))} paid on{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-IN")}
                  </h2>
                  <p className="text-sm text-gray-500 break-all">Order {order._id}</p>
                </div>
                {order.sales.length === 0 && <SaleStatus status={order.status} />}
              </div>
              {order.sales.length > 0 ? (
                <ul className="space-y-4">
                  {order.sales.map((sale) => (
                    <SaleSection key={sale._id} sale={sale} onCancel={handleCancel} />
                  ))}
                </ul>
              ) : (
                <ul className="text-gray-700">
                  {order.items.map((item) => (
                    <li key={item._id}>{item.name || `Product ${item.productId}`} × {item.quantity}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Orders;
