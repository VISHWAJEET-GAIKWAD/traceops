export const sendResponse = (res, statusCode, { data = null, message = 'Success', meta = undefined }) => {
  const payload = {
    success: statusCode < 400,
    message,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};
