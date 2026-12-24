const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let loading;

// Loaded only at checkout, so other pages do not wait for it.
export const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = () => resolve(window.Razorpay);
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("Razorpay could not be loaded"));
    };
    document.body.append(script);
  });
  return loading;
};
