// The API sends messages that are safe to show. Anything else, such as a lost connection, uses the fallback.
export const getErrorMessage = (error, fallback) => error.response?.data?.message || fallback;
