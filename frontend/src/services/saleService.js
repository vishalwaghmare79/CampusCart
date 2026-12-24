import axios from "axios";

const SALE_URL = `${import.meta.env.VITE_API_BASE_URL}/sale`;
const withToken = (token) => ({ headers: { Authorization: token } });

export const fetchSales = async (token) => (await axios.get(SALE_URL, withToken(token))).data;

export const setPickup = async (saleId, pickup, token) =>
  (await axios.put(`${SALE_URL}/${saleId}/pickup`, pickup, withToken(token))).data;

export const completeSale = async (saleId, code, token) =>
  (await axios.post(`${SALE_URL}/${saleId}/complete`, { code }, withToken(token))).data;

export const cancelSale = async (saleId, token) =>
  (await axios.post(`${SALE_URL}/${saleId}/cancel`, {}, withToken(token))).data;
