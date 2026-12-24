import { Ledger } from "../models/ledgerSchema.Model.js";

// Positive amounts are money the platform has. Negative amounts are money it owes or has earned.
const RECEIVED = "received";
const HELD = "held";
const FEES = "platform-fees";
const REFUNDS = "refunds-due";
const sellerAccount = (sellerId) => `seller:${sellerId}`;

const post = async (entry, session) => {
  await Ledger.create([entry], { session });
};

export const recordHeldPayment = (sale, session) =>
  post(
    {
      key: `payment:${sale._id}`,
      type: "payment",
      order: sale.order,
      sale: sale._id,
      lines: [
        { account: RECEIVED, amount: sale.amount },
        { account: HELD, amount: -sale.amount },
      ],
    },
    session
  );

export const recordRelease = (sale, session) =>
  post(
    {
      key: `release:${sale._id}`,
      type: "release",
      order: sale.order,
      sale: sale._id,
      lines: [
        { account: HELD, amount: sale.amount },
        { account: sellerAccount(sale.seller), amount: -sale.sellerAmount },
        { account: FEES, amount: -sale.fee },
      ],
    },
    session
  );

export const recordRefundDue = (sale, session) =>
  post(
    {
      key: `refund:${sale._id}`,
      type: "refund",
      order: sale.order,
      sale: sale._id,
      lines: [
        { account: HELD, amount: sale.amount },
        { account: REFUNDS, amount: -sale.amount },
      ],
    },
    session
  );

// The buyer paid, but the order could not be placed, so all of it is owed back.
export const recordFailedOrder = (orderId, amount, session) =>
  post(
    {
      key: `failed-order:${orderId}`,
      type: "refund",
      order: orderId,
      lines: [
        { account: RECEIVED, amount },
        { account: REFUNDS, amount: -amount },
      ],
    },
    session
  );

export const getBalances = async (match = {}) => {
  const rows = await Ledger.aggregate([
    { $match: match },
    { $unwind: "$lines" },
    { $group: { _id: "$lines.account", total: { $sum: "$lines.amount" } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id, row.total]));
};

export const getSellerBalance = async (sellerId) => {
  const account = sellerAccount(sellerId);
  const balances = await getBalances({ "lines.account": account });
  return -(balances[account] ?? 0) || 0;
};
