async function dataAction(action, ...args) {
  const response = await fetch('/api/data', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, args }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const getCategories = () => dataAction('getCategories');
export const getAllCategories = () => dataAction('getAllCategories');
export const createCategory = (category) => dataAction('createCategory', category);
export const updateCategory = (id, updates) => dataAction('updateCategory', id, updates);
export const deleteCategory = (id) => dataAction('deleteCategory', id);

export const getProducts = (filters = {}) => dataAction('getProducts', filters);
export const getProductById = (id) => dataAction('getProductById', id);
export const getProductBySlug = (slug) => dataAction('getProductBySlug', slug);
export const createProduct = (product) => dataAction('createProduct', product);
export const updateProduct = (id, updates) => dataAction('updateProduct', id, updates);
export const deleteProduct = (id) => dataAction('deleteProduct', id);
export const permanentDeleteProduct = (id) => dataAction('permanentDeleteProduct', id);

export const createOrder = (order) => dataAction('createOrder', order);
export const getOrders = (userId) => dataAction('getOrders', userId);
export const getAllOrders = () => dataAction('getAllOrders');
export const updateOrderStatus = (id, status) => dataAction('updateOrderStatus', id, status);
export const deleteOrder = (id) => dataAction('deleteOrder', id);

export const getReviews = (productId) => dataAction('getReviews', productId);
export const getAllReviews = () => dataAction('getAllReviews');
export const createReview = (review) => dataAction('createReview', review);
export const updateReview = (id, updates) => dataAction('updateReview', id, updates);
export const deleteReview = (id) => dataAction('deleteReview', id);

export const validateCoupon = (code) => dataAction('validateCoupon', code);
export const getAllCoupons = () => dataAction('getAllCoupons');
export const createCoupon = (coupon) => dataAction('createCoupon', coupon);
export const updateCoupon = (id, updates) => dataAction('updateCoupon', id, updates);
export const deleteCoupon = (id) => dataAction('deleteCoupon', id);

export const getDashboardStats = () => dataAction('getDashboardStats');

export function generateSlug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
