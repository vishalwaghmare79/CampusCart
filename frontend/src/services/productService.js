import axios from "axios";

const PRODUCT_URL = `${import.meta.env.VITE_API_BASE_URL}/product`;
const withToken = (token) => (token ? { headers: { Authorization: token } } : undefined);

// Reports failure in the result, so pages can show a message instead of crashing.
const read = async (path, token) => {
  try {
    return (await axios.get(`${PRODUCT_URL}${path}`, withToken(token))).data;
  } catch {
    return { success: false };
  }
};

export const getProductById = (id, token) => read(`/get-product/${id}`, token);

// One page of results. Empty filters are left out of the address.
const getPage = async (path, filters, token, signal) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  return (await axios.get(`${PRODUCT_URL}${path}`, { ...withToken(token), params, signal })).data;
};

export const getProducts = (filters, token, signal) => getPage("/get-products", filters, token, signal);

export const getUserProducts = (filters, token) => getPage("/user-products", filters, token);

// Current prices and stock for the items in a cart.
export const getProductsByIds = (ids) => read(`/get-products?ids=${ids.join(",")}`);

export const createProduct = async (data) => (await axios.post(`${PRODUCT_URL}/create-product`, data)).data;

export const updateProduct = async (id, data) => (await axios.put(`${PRODUCT_URL}/update-product/${id}`, data)).data;

export const deleteProduct = async (id) => (await axios.delete(`${PRODUCT_URL}/delete-product/${id}`)).data;
