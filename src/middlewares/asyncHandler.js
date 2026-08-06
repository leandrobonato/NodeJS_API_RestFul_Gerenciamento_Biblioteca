// Evita repetir try/catch em cada controller: encaminha rejeições da Promise para o errorHandler.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
