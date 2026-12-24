import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "../components/PageHeader";
import SaleStatus from "../components/SaleStatus";
import { ButtonLink } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { EmptyState, Loading, LoadError } from "../components/ui/States";
import useAuth from "../hooks/useAuth";
import { fetchOrders } from "../services/orderService";
import { cancelSale } from "../services/saleService";
import { getErrorMessage } from "../utils/errors";
import { formatDate, formatPaise, formatPickup, formatRupees } from "../utils/format";

const itemNames = (items) => items.map((item) => `${item.name || "Item"} × ${item.quantity}`).join(", ");

const SaleSection = ({ sale, onCancel }) => (
  <li className="py-5 first:pt-0 last:pb-0">
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div>
        <h3 className="font-semibold">{itemNames(sale.items)}</h3>
        <p className="text-muted">
          {formatPaise(sale.amount)}, sold by {sale.sellerName}
        </p>
      </div>
      <SaleStatus status={sale.status} />
    </div>

    {sale.status === "Awaiting Handover" && (
      <>
        <p className="mt-4">
          <span className="font-medium">Pickup: </span>
          {sale.pickup?.at ? formatPickup(sale.pickup) : "waiting for the seller to suggest a place and time"}
        </p>
        <div className="mt-4 rounded-xl bg-accent-soft p-5">
          <p className="text-sm font-medium">Your handover code</p>
          <p className="mt-1 text-3xl font-bold tracking-[0.2em]">{sale.handoverCode}</p>
          <p className="mt-2 max-w-prose text-sm">
            Check the item first, then tell the seller this code. It releases your payment, so never share it before you
            meet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCancel(sale)}
          className="mt-3 py-2 font-medium text-danger underline-offset-4 hover:underline"
        >
          Cancel and request refund
        </button>
      </>
    )}
    {sale.status === "Cancelled" && (
      <p className="mt-3 text-muted">
        Cancelled by the {sale.cancelledBy}. A refund of {formatPaise(sale.amount)} is due.
      </p>
    )}
  </li>
);

const Orders = () => {
  const { auth } = useAuth();
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);
  const [toCancel, setToCancel] = useState(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setOrders((await fetchOrders(auth.token)).data);
    } catch {
      setFailed(true);
    }
  }, [auth.token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    try {
      toast.success((await cancelSale(toCancel._id, auth.token)).message);
    } catch (error) {
      toast.error(getErrorMessage(error, "The order could not be cancelled. Please try again."));
    }
    await load();
  };

  return (
    <>
      <PageHeader title="My orders" />
      {failed && <LoadError onRetry={load}>Your orders could not be loaded.</LoadError>}
      {!failed && !orders && <Loading label="Loading orders" />}
      {!failed && orders?.length === 0 && (
        <EmptyState title="No orders yet" action={<ButtonLink to="/products">Browse items</ButtonLink>}>
          Items you buy will appear here with your handover code.
        </EmptyState>
      )}
      {!failed && orders?.length > 0 && (
        <ul className="space-y-5">
          {orders.map((order) => (
            <li key={order._id} className="rounded-xl border border-line bg-raised p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4 text-sm text-muted">
                <h2>
                  {formatRupees(order.total)} paid on {formatDate(order.createdAt)}
                </h2>
                {order.sales.length === 0 && <SaleStatus status={order.status} />}
              </div>
              {order.sales.length > 0 ? (
                <ul className="divide-y divide-line">
                  {order.sales.map((sale) => (
                    <SaleSection key={sale._id} sale={sale} onCancel={setToCancel} />
                  ))}
                </ul>
              ) : (
                <p className="font-medium">{itemNames(order.items)}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="Cancel this purchase?"
        confirmLabel="Cancel purchase"
        cancelLabel="Keep it"
        onConfirm={handleCancel}
        onClose={() => setToCancel(null)}
      >
        Only cancel if you have not received the item. Your full payment will be marked for refund.
      </ConfirmDialog>
    </>
  );
};

export default Orders;
