// Whole rupees have no decimals. Anything else shows both paise digits.
export const formatPaise = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);

export const formatRupees = (rupees) => formatPaise(Math.round(rupees * 100));

export const formatDate = (date) => new Date(date).toLocaleDateString("en-IN", { dateStyle: "medium" });

export const formatPickup = ({ place, at }) =>
  `${place}, ${new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`;
