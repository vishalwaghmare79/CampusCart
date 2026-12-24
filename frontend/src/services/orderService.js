import axios from "axios";

const ORDER_URL = `${import.meta.env.VITE_API_BASE_URL}/order`;
const withToken = (token) => ({ headers: { Authorization: token } });

export const createOrder = async (items, token) =>
  (await axios.post(`${ORDER_URL}/create-order`, { items }, withToken(token))).data;

export const verifyPayment = async (payment, token) =>
  (await axios.post(`${ORDER_URL}/verify-payment`, payment, withToken(token))).data;

export const fetchOrders = async (token) => (await axios.get(`${ORDER_URL}/get-order`, withToken(token))).data;
