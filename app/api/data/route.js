import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth-server';

export const runtime = 'nodejs';

const adminActions = new Set([
  'getAllCategories',
  'createCategory',
  'updateCategory',
  'deleteCategory',
  'createProduct',
  'updateProduct',
  'deleteProduct',
  'permanentDeleteProduct',
  'getAllOrders',
  'updateOrderStatus',
  'deleteOrder',
  'getAllReviews',
  'createReview',
  'updateReview',
  'deleteReview',
  'getAllCoupons',
  'createCoupon',
  'updateCoupon',
  'deleteCoupon',
  'getDashboardStats',
]);

function now() {
  return new Date().toISOString();
}

function withId(doc) {
  const { _id, ...rest } = doc;
  return rest;
}

function defaults(collection, doc) {
  const timestamp = now();

  if (collection === 'categories') {
    return {
      id: crypto.randomUUID(),
      description: '',
      image_url: '',
      sort_order: 0,
      is_published: true,
      created_at: timestamp,
      updated_at: timestamp,
      ...doc,
    };
  }

  if (collection === 'products') {
    return {
      id: crypto.randomUUID(),
      description: '',
      images: [],
      discount_price: null,
      stock_quantity: 0,
      cooking_time: 0,
      calories: 0,
      spicy_level: 0,
      is_veg: true,
      is_featured: false,
      is_trending: false,
      is_recommended: false,
      is_published: true,
      is_deleted: false,
      created_at: timestamp,
      updated_at: timestamp,
      ...doc,
    };
  }

  if (collection === 'reviews') {
    return {
      id: crypto.randomUUID(),
      rating: 5,
      comment: '',
      is_published: true,
      created_at: timestamp,
      updated_at: timestamp,
      ...doc,
    };
  }

  if (collection === 'coupons') {
    return {
      id: crypto.randomUUID(),
      discount_type: 'percentage',
      min_order_amount: 0,
      max_uses: 0,
      used_count: 0,
      is_active: true,
      valid_from: null,
      valid_until: null,
      created_at: timestamp,
      updated_at: timestamp,
      ...doc,
      code: doc.code?.toUpperCase(),
    };
  }

  return { id: crypto.randomUUID(), created_at: timestamp, updated_at: timestamp, ...doc };
}

async function attachProductData(db, products) {
  const categoryIds = [...new Set(products.map((p) => p.category_id).filter(Boolean))];
  const categories = await db.collection('categories').find({ id: { $in: categoryIds } }).toArray();
  const byId = new Map(categories.map((cat) => [cat.id, withId(cat)]));
  const productIds = products.map((product) => product.id);
  const reviews = await db.collection('reviews')
    .find({ product_id: { $in: productIds }, is_published: true })
    .sort({ created_at: -1 })
    .toArray();
  const reviewsByProduct = new Map();

  reviews.forEach((review) => {
    const current = reviewsByProduct.get(review.product_id) || [];
    current.push(withId(review));
    reviewsByProduct.set(review.product_id, current);
  });

  return products.map((product) => ({
    ...withId(product),
    categories: product.category_id ? byId.get(product.category_id) || null : null,
    reviews: reviewsByProduct.get(product.id) || [],
    review_count: reviewsByProduct.get(product.id)?.length || 0,
    average_rating: reviewsByProduct.get(product.id)?.length
      ? reviewsByProduct.get(product.id).reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviewsByProduct.get(product.id).length
      : null,
  }));
}

export async function POST(request) {
  try {
    const { action, args = [] } = await request.json();
    const user = await getSessionUser();

    if (adminActions.has(action) && user?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const db = await getDb();

    switch (action) {
      case 'getCategories': {
        const data = await db.collection('categories')
          .find({ is_published: true })
          .sort({ sort_order: 1 })
          .toArray();
        return NextResponse.json(data.map(withId));
      }

      case 'getAllCategories': {
        const data = await db.collection('categories').find({}).sort({ sort_order: 1 }).toArray();
        return NextResponse.json(data.map(withId));
      }

      case 'createCategory': {
        const doc = defaults('categories', args[0]);
        await db.collection('categories').insertOne(doc);
        return NextResponse.json(doc);
      }

      case 'updateCategory': {
        const [id, updates] = args;
        await db.collection('categories').updateOne({ id }, { $set: { ...updates, updated_at: now() } });
        const doc = await db.collection('categories').findOne({ id });
        return NextResponse.json(withId(doc));
      }

      case 'deleteCategory': {
        await db.collection('categories').deleteOne({ id: args[0] });
        return NextResponse.json({ ok: true });
      }

      case 'getProducts': {
        const [filters = {}] = args;
        const query = { is_deleted: false };
        if (filters.categoryId) query.category_id = filters.categoryId;
        if (filters.isVeg !== undefined) query.is_veg = filters.isVeg;
        if (filters.isFeatured) query.is_featured = true;
        if (filters.isTrending) query.is_trending = true;
        if (filters.isRecommended) query.is_recommended = true;
        if (filters.isPublished !== undefined) query.is_published = filters.isPublished;
        else if (user?.role !== 'admin') query.is_published = true;

        const products = await db.collection('products').find(query).sort({ created_at: -1 }).toArray();
        return NextResponse.json(await attachProductData(db, products));
      }

      case 'getProductById': {
        const product = await db.collection('products').findOne({ id: args[0] });
        if (!product) return NextResponse.json(null);
        const [withCategory] = await attachProductData(db, [product]);
        return NextResponse.json(withCategory);
      }

      case 'getProductBySlug': {
        const product = await db.collection('products').findOne({ slug: args[0] });
        if (!product) return NextResponse.json(null);
        const [withCategory] = await attachProductData(db, [product]);
        return NextResponse.json(withCategory);
      }

      case 'createProduct': {
        const doc = defaults('products', args[0]);
        await db.collection('products').insertOne(doc);
        return NextResponse.json(doc);
      }

      case 'updateProduct': {
        const [id, updates] = args;
        await db.collection('products').updateOne({ id }, { $set: { ...updates, updated_at: now() } });
        const doc = await db.collection('products').findOne({ id });
        return NextResponse.json(withId(doc));
      }

      case 'deleteProduct': {
        await db.collection('products').updateOne({ id: args[0] }, { $set: { is_deleted: true, updated_at: now() } });
        return NextResponse.json({ ok: true });
      }

      case 'permanentDeleteProduct': {
        await db.collection('products').deleteOne({ id: args[0] });
        return NextResponse.json({ ok: true });
      }

      case 'createOrder': {
        const order = args[0];
        const order_items = (order.items || []).map((item) => ({
          id: crypto.randomUUID(),
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          price: item.price,
          variant: item.variant || '',
          subtotal: item.price * item.quantity,
        }));
        const doc = defaults('orders', {
          ...order,
          user_id: user?.id || null,
          items: undefined,
          order_items,
          order_number: `CK${Date.now().toString(36).toUpperCase()}`,
          status: 'pending',
          payment_status: order.payment_method === 'cod' ? 'pending' : 'paid',
        });
        await db.collection('orders').insertOne(doc);
        return NextResponse.json(doc);
      }

      case 'getOrders': {
        if (!user || user.id !== args[0]) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        const data = await db.collection('orders').find({ user_id: args[0] }).sort({ created_at: -1 }).toArray();
        return NextResponse.json(data.map(withId));
      }

      case 'getAllOrders': {
        const orders = await db.collection('orders').find({}).sort({ created_at: -1 }).toArray();
        const userIds = [...new Set(orders.map((o) => o.user_id).filter(Boolean))];
        const users = await db.collection('users')
          .find({ id: { $in: userIds } }, { projection: { password_hash: 0 } })
          .toArray();
        const byId = new Map(users.map((u) => [u.id, withId(u)]));
        return NextResponse.json(orders.map((order) => ({
          ...withId(order),
          user_profiles: byId.get(order.user_id) || {
            full_name: order.delivery_address?.full_name || 'Guest',
            email: '',
          },
        })));
      }

      case 'updateOrderStatus': {
        const [id, status] = args;
        await db.collection('orders').updateOne({ id }, { $set: { status, updated_at: now() } });
        const doc = await db.collection('orders').findOne({ id });
        return NextResponse.json(withId(doc));
      }

      case 'deleteOrder': {
        await db.collection('orders').deleteOne({ id: args[0] });
        return NextResponse.json({ ok: true });
      }

      case 'getReviews': {
        const data = await db.collection('reviews')
          .find({ product_id: args[0], is_published: true })
          .sort({ created_at: -1 })
          .toArray();
        return NextResponse.json(data.map(withId));
      }

      case 'getAllReviews': {
        const reviews = await db.collection('reviews').find({}).sort({ created_at: -1 }).toArray();
        const productIds = [...new Set(reviews.map((r) => r.product_id).filter(Boolean))];
        const products = await db.collection('products').find({ id: { $in: productIds } }).toArray();
        const byId = new Map(products.map((p) => [p.id, withId(p)]));
        return NextResponse.json(reviews.map((review) => ({
          ...withId(review),
          products: byId.get(review.product_id) || null,
        })));
      }

      case 'createReview': {
        const doc = defaults('reviews', args[0]);
        await db.collection('reviews').insertOne(doc);
        return NextResponse.json(doc);
      }

      case 'updateReview': {
        const [id, updates] = args;
        await db.collection('reviews').updateOne({ id }, { $set: { ...updates, updated_at: now() } });
        const doc = await db.collection('reviews').findOne({ id });
        return NextResponse.json(withId(doc));
      }

      case 'deleteReview': {
        await db.collection('reviews').deleteOne({ id: args[0] });
        return NextResponse.json({ ok: true });
      }

      case 'validateCoupon': {
        const code = args[0]?.toUpperCase();
        const coupon = await db.collection('coupons').findOne({ code, is_active: true });
        if (!coupon) return NextResponse.json(null);

        const current = new Date();
        if (coupon.valid_from && new Date(coupon.valid_from) > current) return NextResponse.json(null);
        if (coupon.valid_until && new Date(coupon.valid_until) < current) return NextResponse.json(null);
        if (coupon.max_uses > 0 && coupon.used_count >= coupon.max_uses) return NextResponse.json(null);

        return NextResponse.json(withId(coupon));
      }

      case 'getAllCoupons': {
        const data = await db.collection('coupons').find({}).sort({ created_at: -1 }).toArray();
        return NextResponse.json(data.map(withId));
      }

      case 'createCoupon': {
        const doc = defaults('coupons', args[0]);
        await db.collection('coupons').insertOne(doc);
        return NextResponse.json(doc);
      }

      case 'updateCoupon': {
        const [id, updates] = args;
        const patch = { ...updates, updated_at: now() };
        if (patch.code) patch.code = patch.code.toUpperCase();
        await db.collection('coupons').updateOne({ id }, { $set: patch });
        const doc = await db.collection('coupons').findOne({ id });
        return NextResponse.json(withId(doc));
      }

      case 'deleteCoupon': {
        await db.collection('coupons').deleteOne({ id: args[0] });
        return NextResponse.json({ ok: true });
      }

      case 'getDashboardStats': {
        const [totalOrders, totalProducts, totalCategories, totalReviews, orders] = await Promise.all([
          db.collection('orders').countDocuments(),
          db.collection('products').countDocuments({ is_deleted: false }),
          db.collection('categories').countDocuments(),
          db.collection('reviews').countDocuments(),
          db.collection('orders').find({}).project({ total: 1, status: 1, created_at: 1, id: 1 }).toArray(),
        ]);

        return NextResponse.json({
          totalOrders,
          totalRevenue: orders.reduce((sum, order) => sum + Number(order.total || 0), 0),
          totalProducts,
          totalCategories,
          totalReviews,
          pendingOrders: orders.filter((order) => order.status === 'pending').length,
          deliveredOrders: orders.filter((order) => order.status === 'delivered').length,
          orders: orders.map(withId),
        });
      }

      default:
        return NextResponse.json({ error: 'Unknown data action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
