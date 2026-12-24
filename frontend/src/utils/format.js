// Whole rupees have no decimals. Anything else shows both paise digits.
export const formatPaise = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);

export const formatPickup = ({ place, at }) =>
  `${place}, ${new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`;
