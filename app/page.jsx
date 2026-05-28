'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
  ArrowRight,
  ChefHat,
  Clock,
  Flame,
  Leaf,
  Heart,
  ShoppingCart,
  Star,
  Tags,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { getCategories, getProducts } from '@/lib/db';
import { useCart } from '@/contexts/CartContext';
import { toast } from 'sonner';

const fallbackHeroImage = 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg';

function ProductCard({ product, onAdd, isFavorite, onToggleFavorite }) {
  const price = product.discount_price || product.price;
  const hasReviews = product.review_count > 0 && product.average_rating;

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-lg">
      <div className="relative aspect-[4/3] bg-gray-100">
        <img
          src={product.images?.[0] || fallbackHeroImage}
          alt={product.name}
          className="h-full w-full object-cover"
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="absolute right-3 top-3 h-9 w-9 rounded-full p-0"
          onClick={() => onToggleFavorite(product.id)}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-700'}`} />
        </Button>
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {product.is_veg && (
            <Badge className="bg-green-500">
              <Leaf className="mr-1 h-3 w-3" /> Veg
            </Badge>
          )}
          {product.spicy_level >= 2 && (
            <Badge className="bg-red-500">
              <Flame className="mr-1 h-3 w-3" /> Spicy
            </Badge>
          )}
        </div>
      </div>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-900">{product.name}</h3>
            <p className="mt-1 text-sm text-gray-500">{product.categories?.name || 'Menu item'}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 text-sm text-gray-500">
            <Clock className="h-4 w-4" />
            {product.cooking_time || 15}m
          </div>
        </div>
        <p className="line-clamp-2 min-h-[40px] text-sm text-gray-600">
          {product.description || 'Freshly prepared in our cloud kitchen.'}
        </p>
        {hasReviews && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="flex items-center gap-1 text-yellow-500">
              <Star className="h-4 w-4 fill-yellow-400" />
              {Number(product.average_rating).toFixed(1)}
            </div>
            <span>({product.review_count} reviews)</span>
          </div>
        )}
      </CardHeader>
      <CardContent className="pb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-orange-500">Rs {Number(price || 0).toFixed(0)}</span>
          {product.discount_price && (
            <span className="text-sm text-gray-400 line-through">Rs {Number(product.price || 0).toFixed(0)}</span>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full bg-orange-500 hover:bg-orange-600" onClick={() => onAdd(product)}>
          <ShoppingCart className="mr-2 h-4 w-4" />
          Add to Cart
        </Button>
      </CardFooter>
    </Card>
  );
}

function ProductSection({ title, subtitle, products, onAdd, favoriteIds, onToggleFavorite }) {
  return (
    <section className="py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
          <p className="mt-1 text-gray-600">{subtitle}</p>
        </div>
        <Link href="/menu">
          <Button variant="outline">
            View All <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {products.slice(0, 6).map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAdd={onAdd}
            isFavorite={favoriteIds.includes(product.id)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { addItem, itemCount } = useCart();
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedFavorites = localStorage.getItem('favoriteProducts');
    if (savedFavorites) {
      try {
        setFavoriteIds(JSON.parse(savedFavorites));
      } catch (error) {
        setFavoriteIds([]);
      }
    }
    setFavoriteCount(() => {
      try {
        const parsed = JSON.parse(localStorage.getItem('favoriteProducts') || '[]');
        return Array.isArray(parsed) ? parsed.length : 0;
      } catch (e) {
        return 0;
      }
    });
    const handler = (e) => {
      try {
        const next = e?.detail ?? JSON.parse(localStorage.getItem('favoriteProducts') || '[]');
        setFavoriteCount(Array.isArray(next) ? next.length : 0);
        setFavoriteIds(Array.isArray(next) ? next : []);
      } catch (err) {
        // ignore
      }
    };
    window.addEventListener('favorites:changed', handler);

    async function loadHomeData() {
      try {
        const [categoryData, productData] = await Promise.all([
          getCategories(),
          getProducts(),
        ]);
        setCategories(categoryData);
        setProducts(productData);
      } catch (error) {
        toast.error('Failed to load menu data');
      } finally {
        setLoading(false);
      }
    }

    loadHomeData();
    return () => window.removeEventListener('favorites:changed', handler);
  }, []);

  function toggleFavorite(productId) {
    setFavoriteIds((current) => {
      const next = current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      localStorage.setItem('favoriteProducts', JSON.stringify(next));
      // notify other components (same-page listeners) that favorites changed
      try {
        window.dispatchEvent(new CustomEvent('favorites:changed', { detail: next }));
      } catch (e) {
        // ignore
      }
      setFavoriteCount(next.length);
      return next;
    });
  }

  const featuredProducts = useMemo(
    () => products.filter((product) => product.is_featured),
    [products]
  );
  const trendingProducts = useMemo(
    () => products.filter((product) => product.is_trending),
    [products]
  );
  const recommendedProducts = useMemo(
    () => products.filter((product) => product.is_recommended),
    [products]
  );
  const latestProducts = useMemo(() => products.slice(0, 6), [products]);
  const heroProduct = featuredProducts[0] || trendingProducts[0] || products[0];
  const heroImage = heroProduct?.images?.[0] || fallbackHeroImage;

  const sections = [
    {
      title: 'Featured Dishes',
      subtitle: 'Admin-marked highlights appear here automatically.',
      products: featuredProducts.length ? featuredProducts : latestProducts,
    },
    ...(trendingProducts.length > 0
      ? [{
        title: 'Trending Now',
        subtitle: 'Products marked as trending from admin.',
        products: trendingProducts,
      }]
      : []),
    ...(recommendedProducts.length > 0
      ? [{
        title: 'Recommended For You',
        subtitle: 'Chef picks and recommended menu items.',
        products: recommendedProducts,
      }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 border-b bg-white/90 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <nav className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2">
              <ChefHat className="h-8 w-8 text-orange-500" />
              <span className="text-2xl font-bold text-gray-900">CloudKitchen</span>
            </Link>
            <div className="hidden items-center gap-6 md:flex">
              <Link href="#categories" className="text-gray-600 hover:text-orange-500">Categories</Link>
              <Link href="#menu" className="text-gray-600 hover:text-orange-500">Menu</Link>
              <Link href="/auth/login" className="text-gray-600 hover:text-orange-500">Admin</Link>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/menu" className="relative">
                <Button className="bg-orange-500 hover:bg-orange-600">Order Now</Button>
              </Link>
              <Link href="/menu" className="flex items-center">
                <div className="relative inline-flex items-center">
                  <ShoppingCart className="h-5 w-5 text-gray-700" />
                  {itemCount > 0 && (
                    <span className="absolute -top-2 -right-3 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">{itemCount}</span>
                  )}
                </div>
              </Link>
              <div className="relative inline-flex items-center">
                <Heart className="h-5 w-5 text-gray-700" />
                {favoriteCount > 0 && (
                  <span className="absolute -top-2 -right-3 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white">{favoriteCount}</span>
                )}
              </div>
            </div>
          </nav>
        </div>
      </header>

      <section className="bg-white">
        <div className="container mx-auto grid gap-10 px-4 py-14 lg:grid-cols-[1fr_520px] lg:items-center">
          <div className="space-y-6">
            <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">
              Fresh from the admin menu
            </Badge>
            <h1 className="text-5xl font-bold leading-tight text-gray-950 lg:text-6xl">
              Order freshly cooked food without logging in
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-gray-600">
              Categories and dishes on this page come directly from the admin panel. Add products, publish them, and they show up here for customers.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/menu">
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600">
                  Browse Menu <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="#categories">
                <Button size="lg" variant="outline">
                  View Categories
                </Button>
              </Link>
            </div>
            <div className="grid max-w-xl grid-cols-3 gap-3 pt-4">
              <div className="rounded-lg border bg-gray-50 p-4">
                <Tags className="mb-2 h-5 w-5 text-orange-500" />
                <p className="text-2xl font-bold">{categories.length}</p>
                <p className="text-sm text-gray-500">Categories</p>
              </div>
              <div className="rounded-lg border bg-gray-50 p-4">
                <UtensilsCrossed className="mb-2 h-5 w-5 text-orange-500" />
                <p className="text-2xl font-bold">{products.length}</p>
                <p className="text-sm text-gray-500">Dishes</p>
              </div>
              <div className="rounded-lg border bg-gray-50 p-4">
                <Truck className="mb-2 h-5 w-5 text-orange-500" />
                <p className="text-2xl font-bold">30m</p>
                <p className="text-sm text-gray-500">Delivery</p>
              </div>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-lg bg-gray-100 shadow-xl">
            <img src={heroImage} alt={heroProduct?.name || 'CloudKitchen food'} className="h-[420px] w-full object-cover" />
            {heroProduct && (
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6 text-white">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm uppercase tracking-wide">Today Highlight</span>
                </div>
                <h2 className="mt-2 text-3xl font-bold">{heroProduct.name}</h2>
                <p className="mt-1 text-white/80">{heroProduct.description || 'Freshly prepared and ready to order.'}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4">
        <section id="categories" className="py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Categories</h2>
              <p className="mt-1 text-gray-600">Published categories from admin appear here.</p>
            </div>
            <Link href="/menu">
              <Button variant="outline">Full Menu</Button>
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, index) => (
                <div key={index} className="h-40 animate-pulse rounded-lg bg-white" />
              ))}
            </div>
          ) : categories.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/menu?category=${encodeURIComponent(category.id)}`}
                  className="group overflow-hidden rounded-lg border bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="aspect-[16/9] bg-gray-100">
                    <img
                      src={category.image_url || fallbackHeroImage}
                      alt={category.name}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900">{category.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                      {category.description || 'Explore dishes in this category.'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed bg-white p-8 text-center text-gray-500">
              No categories yet. Create and publish categories from the admin panel.
            </div>
          )}
        </section>

        <div id="menu">
          {sections.map((section) => (
            <ProductSection
              key={section.title}
              title={section.title}
              subtitle={section.subtitle}
              products={section.products}
              onAdd={addItem}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      </main>

      <section className="bg-gradient-to-r from-orange-500 to-red-500 py-16 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold">Ready to order?</h2>
          <p className="mt-3 text-lg text-orange-100">No customer account needed. Pick food, checkout, and wait for delivery.</p>
          <Link href="/menu" className="mt-6 inline-block">
            <Button size="lg" variant="secondary" className="bg-white text-orange-600 hover:bg-orange-50">
              Start Ordering
            </Button>
          </Link>
        </div>
      </section>

      <footer className="bg-gray-950 py-10 text-white">
        <div className="container mx-auto flex flex-col gap-6 px-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ChefHat className="h-7 w-7 text-orange-500" />
              <span className="text-xl font-bold">CloudKitchen</span>
            </div>
            <p className="mt-2 text-sm text-gray-400">Admin-managed menu. Guest-friendly ordering.</p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-gray-300">
            <Link href="/menu" className="hover:text-orange-400">Menu</Link>
            <Link href="/checkout" className="hover:text-orange-400">Checkout</Link>
            {/* <Link href="/auth/login" className="hover:text-orange-400">Admin Login</Link> */}
          </div>
        </div>
      </footer>
    </div>
  );
}
