const STYLES = {
  "Awaiting Handover": "bg-notice-soft text-notice",
  Completed: "bg-accent-soft text-accent-strong",
  "Refund Due": "bg-danger-soft text-danger",
};

const SaleStatus = ({ status }) => (
  <span
    className={`inline-block whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-medium ${
      STYLES[status] || "bg-surface text-ink"
    }`}
  >
    {status}
  </span>
);

export default SaleStatus;
