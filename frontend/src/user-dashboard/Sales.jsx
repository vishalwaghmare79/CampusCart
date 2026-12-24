import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "../components/PageHeader";
import SaleStatus from "../components/SaleStatus";
import { Button, ButtonLink } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { EmptyState, Loading, LoadError } from "../components/ui/States";
import useAuth from "../hooks/useAuth";
import { cancelSale, completeSale, fetchSales, setPickup } from "../services/saleService";
import { getErrorMessage } from "../utils/errors";
import { formatDate, formatPaise, formatPickup } from "../utils/format";

// datetime-local needs local time without a zone.
const toLocalInput = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

const SaleCard = ({ sale, onAction }) => {
  const [place, setPlace] = useState(sale.pickup?.place || "");
  const [at, setAt] = useState(sale.pickup?.at ? toLocalInput(new Date(sale.pickup.at)) : "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const run = async (action) => {
    setBusy(true);
    await onAction(action);
    setBusy(false);
  };

  const submitPickup = (event) => {
    event.preventDefault();
    run((token) => setPickup(sale._id, { place, at: new Date(at).toISOString() }, token));
  };

  const submitCode = (event) => {
    event.preventDefault();
    run((token) => completeSale(sale._id, code, token));
  };

  return (
    <li className="rounded-xl border border-line bg-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="font-semibold">{sale.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</h2>
          <p className="text-muted">
            Bought by {sale.buyerName} on {formatDate(sale.createdAt)}
          </p>
        </div>
        <SaleStatus status={sale.status} />
      </div>

      <p className="mt-4">
        You get <strong className="font-semibold">{formatPaise(sale.sellerAmount)}</strong>
        <span className="text-muted">
          {" "}
          ({formatPaise(sale.amount)} minus a {formatPaise(sale.fee)} fee)
        </span>
      </p>
      {sale.pickup?.at && (
        <p className="mt-1">
          <span className="font-medium">Pickup: </span>
          {formatPickup(sale.pickup)}
        </p>
      )}
      {sale.cancelledBy && <p className="mt-1 text-muted">Cancelled by the {sale.cancelledBy}</p>}

      {sale.status === "Awaiting Handover" && (
        <>
          <div className="mt-6 grid gap-8 border-t border-line pt-6 lg:grid-cols-2">
            <form onSubmit={submitPickup} className="space-y-4">
              <h3 className="font-semibold">1. Agree where to meet</h3>
              <Field
                label="Place on campus"
                placeholder="Library main gate"
                value={place}
                onChange={(event) => setPlace(event.target.value)}
                minLength={3}
                maxLength={120}
                required
              />
              <Field
                label="Date and time"
                type="datetime-local"
                min={toLocalInput(new Date())}
                value={at}
                onChange={(event) => setAt(event.target.value)}
                required
              />
              <Button type="submit" variant="secondary" disabled={busy}>
                {sale.pickup?.at ? "Change pickup" : "Send to buyer"}
              </Button>
            </form>

            <form onSubmit={submitCode} className="space-y-4">
              <h3 className="font-semibold">2. Hand over the item</h3>
              <Field
                label="Buyer's 6-digit code"
                hint="Ask for the code before you give them the item. Without it, you will not be paid."
                className="tracking-[0.2em]"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="off"
                pattern="\d{6}"
                required
              />
              <Button type="submit" disabled={busy || code.length !== 6}>
                Complete handover
              </Button>
            </form>
          </div>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={busy}
            className="mt-6 py-2 font-medium text-danger underline-offset-4 hover:underline disabled:opacity-50"
          >
            Cancel sale
          </button>
        </>
      )}

      <ConfirmDialog
        open={confirming}
        title="Cancel this sale?"
        confirmLabel="Cancel sale"
        cancelLabel="Keep it"
        onConfirm={() => run((token) => cancelSale(sale._id, token))}
        onClose={() => setConfirming(false)}
      >
        The item goes back on sale, and the buyer is owed a full refund.
      </ConfirmDialog>
    </li>
  );
};

const Sales = () => {
  const { auth } = useAuth();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData(await fetchSales(auth.token));
    } catch {
      setFailed(true);
    }
  }, [auth.token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (action) => {
    try {
      toast.success((await action(auth.token)).message);
    } catch (error) {
      toast.error(getErrorMessage(error, "Something went wrong. Please try again."));
    }
    await load();
  };

  return (
    <>
      <PageHeader title="My sales" />
      {failed && <LoadError onRetry={load}>Your sales could not be loaded.</LoadError>}
      {!failed && !data && <Loading label="Loading sales" />}
      {!failed && data && (
        <>
          <dl className="mb-8 grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-raised">
            {[
              ["Ready to pay out", data.earnings.available],
              ["Held until handover", data.earnings.held],
            ].map(([label, amount]) => (
              <div key={label} className="p-4 sm:p-5">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight">{formatPaise(amount)}</dd>
              </div>
            ))}
          </dl>
          {data.sales.length === 0 ? (
            <EmptyState
              title="No sales yet"
              action={<ButtonLink to="/user/dashboard/sell-product">Sell an item</ButtonLink>}
            >
              When someone buys your item, you will arrange the pickup here.
            </EmptyState>
          ) : (
            <ul className="space-y-5">
              {data.sales.map((sale) => (
                <SaleCard key={sale._id} sale={sale} onAction={handleAction} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
};

export default Sales;
