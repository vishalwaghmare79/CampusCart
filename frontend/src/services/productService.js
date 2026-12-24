import axios from "axios";

const PRODUCT_URL = `${import.meta.env.VITE_API_BASE_URL}/product`;
const withToken = (token) => (token ? { headers: { Authorization: token } } : undefined);

// These two report failure in the result, so pages can show a message instead of crashing.
const read = async (path, token) => {
  try {
    return (await axios.get(`${PRODUCT_URL}${path}`, withToken(token))).data;
  } catch {
    return { success: false };
  }
};

export const getProductById = (id, token) => read(`/get-product/${id}`, token);

export const getAllProducts = (token) => read("/get-products", token);

export const getUserProducts = async (token) =>
  (await axios.get(`${PRODUCT_URL}/user-products`, withToken(token))).data;

export const createProduct = async (data) => (await axios.post(`${PRODUCT_URL}/create-product`, data)).data;

export const updateProduct = async (id, data) => (await axios.put(`${PRODUCT_URL}/update-product/${id}`, data)).data;

export const deleteProduct = async (id) => (await axios.delete(`${PRODUCT_URL}/delete-product/${id}`)).data;
