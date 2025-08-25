export const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

export const validatePassword = (password) => {
  const regex = /^(?=.*[A-Z])(?=.*[\W_]).{8,16}$/;
  return regex.test(password);
};

export const validateName = (name) => {
  return typeof name === "string" && name.length >= 20 && name.length <= 60;
};

export const validateAddress = (address) => {
  return typeof address === "string" && address.length <= 400;
};

export const validateRating = (rating) => {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
};
