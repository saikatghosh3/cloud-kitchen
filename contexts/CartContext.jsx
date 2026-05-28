'use client';

import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [deliveryFee, setDeliveryFee] = useState(50);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setItems(JSON.parse(savedCart));
      } catch (e) {
        console.error('Failed to parse cart', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1, variant = '') => {
    setItems(currentItems => {
      const existingIndex = currentItems.findIndex(
        item => item.id === product.id && item.variant === variant
      );

      if (existingIndex > -1) {
        const newItems = [...currentItems];
        newItems[existingIndex].quantity += quantity;
        return newItems;
      }

      return [...currentItems, {
        id: product.id,
        name: product.name,
        price: product.discount_price || product.price,
        original_price: product.price,
        image: product.images?.[0] || '',
        variant,
        quantity,
        product_id: product.id,
      }];
    });
    setIsOpen(true);
  };

  const removeItem = (productId, variant = '') => {
    setItems(currentItems =>
      currentItems.filter(item => !(item.id === productId && item.variant === variant))
    );
  };

  const updateQuantity = (productId, quantity, variant = '') => {
    if (quantity <= 0) {
      removeItem(productId, variant);
      return;
    }

    setItems(currentItems =>
      currentItems.map(item =>
        item.id === productId && item.variant === variant
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    setCoupon(null);
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const discountAmount = coupon
    ? coupon.discount_type === 'percentage'
      ? (subtotal * coupon.discount_value) / 100
      : coupon.discount_value
    : 0;

  const total = Math.max(0, subtotal - discountAmount + deliveryFee);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        coupon,
        setCoupon,
        deliveryFee,
        subtotal,
        discountAmount,
        total,
        isOpen,
        setIsOpen,
        itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
