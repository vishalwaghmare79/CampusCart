import React from "react";

const STYLES = {
  "Awaiting Handover": "bg-amber-100 text-amber-900",
  Completed: "bg-green-100 text-green-900",
  Cancelled: "bg-gray-200 text-gray-800",
  "Refund Due": "bg-red-100 text-red-900",
};

const SaleStatus = ({ status }) => (
  <span
    className={`inline-block whitespace-nowrap px-3 py-1 rounded-full text-sm font-medium ${
      STYLES[status] || "bg-blue-100 text-blue-900"
    }`}
  >
    {status}
  </span>
);

export default SaleStatus;
