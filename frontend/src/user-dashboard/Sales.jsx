import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import useAuth from "../hooks/useAuth";
import SaleStatus from "../components/SaleStatus";
import { cancelSale, completeSale, fetchSales, setPickup } from "../services/saleService";
import { formatPaise, formatPickup } from "../utils/format";

const inputClass =
  "w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";
const labelClass = "block text-sm font-medium text-gray-700 mb-1";

// datetime-local needs local time without a zone.
const toLocalInput = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

const SaleCard = ({ sale, onAction }) => {
  const [place, setPlace] = useState(sale.pickup?.place || "");
  const [at, setAt] = useState(sale.pickup?.at ? toLocalInput(new Date(sale.pickup.at)) : "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const open = sale.status === "Awaiting Handover";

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

  const cancel = () => {
    if (window.confirm("Cancel this sale? The buyer will be owed a full refund.")) {
      run((token) => cancelSale(sale._id, token));
    }
  };

  return (
    <li className="bg-white shadow-md rounded-lg p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            {sale.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}
          </h2>
          <p className="text-gray-600">
            Bought by {sale.buyerName} on {new Date(sale.createdAt).toLocaleDateString("en-IN")}
          </p>
        </div>
        <SaleStatus status={sale.status} />
      </div>

      <p className="mt-3 text-gray-700">
        You get <strong>{formatPaise(sale.sellerAmount)}</strong> ({formatPaise(sale.amount)} minus a{" "}
        {formatPaise(sale.fee)} fee)
      </p>
      {sale.pickup?.at && <p className="mt-1 text-gray-700">Pickup: {formatPickup(sale.pickup)}</p>}
      {sale.cancelledBy && <p className="mt-1 text-gray-700">Cancelled by the {sale.cancelledBy}</p>}

      {open && (
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitPickup} className="space-y-3">
            <h3 className="font-semibold">1. Agree where to meet</h3>
            <div>
              <label htmlFor={`place-${sale._id}`} className={labelClass}>Place on campus</label>
              <input
                id={`place-${sale._id}`}
                className={inputClass}
                value={place}
                onChange={(event) => setPlace(event.target.value)}
                placeholder="Library main gate"
                minLength={3}
                maxLength={120}
                required
              />
            </div>
            <div>
              <label htmlFor={`at-${sale._id}`} className={labelClass}>Date and time</label>
              <input
                id={`at-${sale._id}`}
                type="datetime-local"
                className={inputClass}
                value={at}
                min={toLocalInput(new Date())}
                onChange={(event) => setAt(event.target.value)}
                required
              />
            </div>
            <button
              disabled={busy}
              className="px-4 py-2 rounded-md border border-blue-600 text-blue-700 hover:bg-blue-50 disabled:opacity-50"
            >
              {sale.pickup?.at ? "Change pickup" : "Send pickup details"}
            </button>
          </form>

          <form onSubmit={submitCode} className="space-y-3">
            <h3 className="font-semibold">2. Hand over the item</h3>
            <p className="text-sm text-gray-600">
              Ask the buyer for their 6-digit code before you give them the item. Without it, you will not be paid.
            </p>
            <div>
              <label htmlFor={`code-${sale._id}`} className={labelClass}>Buyer's code</label>
              <input
                id={`code-${sale._id}`}
                className={`${inputClass} tracking-widest`}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="off"
                pattern="\d{6}"
                required
              />
            </div>
            <button
              disabled={busy || code.length !== 6}
              className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Complete handover
            </button>
          </form>

          <button
            type="button"
            onClick={cancel}
            disabled={busy}
            className="justify-self-start text-red-700 underline disabled:opacity-50"
          >
            Cancel sale
          </button>
        </div>
      )}
    </li>
  );
};

const Sales = () => {
  const { auth } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await fetchSales(auth.token));
      setError("");
    } catch {
      setError("Your sales could not be loaded. Please try again.");
    }
  }, [auth.token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (action) => {
    try {
      const res = await action(auth.token);
      toast.success(res.message);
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
  if (!data) return <div className="text-center py-8">Loading sales...</div>;

  return (
    <div className="container mx-auto min-h-screen px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">My Sales</h1>
      <dl className="grid gap-4 sm:grid-cols-2 mb-8">
        <div className="bg-white shadow-md rounded-lg p-4">
          <dt className="text-gray-600">Ready to pay out</dt>
          <dd className="text-2xl font-bold">{formatPaise(data.earnings.available)}</dd>
        </div>
        <div className="bg-white shadow-md rounded-lg p-4">
          <dt className="text-gray-600">Held until handover</dt>
          <dd className="text-2xl font-bold">{formatPaise(data.earnings.held)}</dd>
        </div>
      </dl>
      {data.sales.length === 0 ? (
        <p className="text-gray-600">No sales yet. When someone buys your item, it will appear here.</p>
      ) : (
        <ul className="space-y-6">
          {data.sales.map((sale) => (
            <SaleCard key={sale._id} sale={sale} onAction={handleAction} />
          ))}
        </ul>
      )}
    </div>
  );
};

export default Sales;
