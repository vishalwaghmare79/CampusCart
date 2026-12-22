// Last middleware in the chain. Details go to the log, never to the client.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.name === "MulterError" ? 400 : err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal Server Error" : err.message,
  });
};
