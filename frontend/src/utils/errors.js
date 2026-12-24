// The API explains problems the user can fix (4xx). For server faults and lost connections, use the fallback.
export const getErrorMessage = (error, fallback) => {
  const { status, data } = error.response ?? {};
  return status < 500 && data?.message ? data.message : fallback;
};
