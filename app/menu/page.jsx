'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  ChefHat, Search, ShoppingCart, Leaf, Flame, Clock, Star,
  Minus, Plus, Trash2, Tag, UtensilsCrossed, Heart
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { getCategories, getProducts } from '@/lib/db';
import { toast } from 'sonner';
import { signOut } from '@/lib/supabase';

export default function MenuPage() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const { items, addItem, removeItem, updateQuantity, subtotal, total, itemCount, isOpen, setIsOpen } = useCart();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [vegFilter, setVegFilter] = useState('all');
  const [spicyFilter, setSpicyFilter] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [showFavorites, setShowFavorites] = useState(false);

  useEffect(() => {
    const savedFavorites = localStorage.getItem('favoriteProducts');
    if (savedFavorites) {
      try {
        setFavoriteIds(JSON.parse(savedFavorites));
      } catch (error) {
        setFavoriteIds([]);
      }
    }

    const categoryFromUrl = new URLSearchParams(window.location.search).get('category');
    if (categoryFromUrl) {
      setSelectedCategory(categoryFromUrl);
    }
    loadData();
  }, []);

  async function loadData() {
    try {
      const [categoriesData, productsData] = await Promise.all([
        getCategories(),
        getProducts(),
      ]);
      setCategories(categoriesData);
      setProducts(productsData);
    } catch (error) {
      toast.error('Failed to load menu');
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || product.category_id === selectedCategory;
    const matchesVeg = vegFilter === 'all' ||
      (vegFilter === 'veg' && product.is_veg) ||
      (vegFilter === 'non-veg' && !product.is_veg);
    const matchesSpicy = spicyFilter === 'all' ||
      (spicyFilter === 'spicy' && product.spicy_level >= 2) ||
      (spicyFilter === 'mild' && product.spicy_level < 2);
    const matchesFavorites = !showFavorites || favoriteIds.includes(product.id);

    return matchesSearch && matchesCategory && matchesVeg && matchesSpicy && matchesFavorites;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'price-low': return (a.discount_price || a.price) - (b.discount_price || b.price);
      case 'price-high': return (b.discount_price || b.price) - (a.discount_price || a.price);
      case 'name': return a.name.localeCompare(b.name);
      case 'featured':
        if (a.is_featured && !b.is_featured) return -1;
        if (!a.is_featured && b.is_featured) return 1;
        return 0;
      default: return 0;
    }
  });

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const getCartItem = (productId) => {
    return items.find(item => item.id === productId);
  };

  function toggleFavorite(productId) {
    setFavoriteIds((current) => {
      const next = current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      localStorage.setItem('favoriteProducts', JSON.stringify(next));
      try {
        window.dispatchEvent(new CustomEvent('favorites:changed', { detail: next }));
      } catch (e) {
        // ignore
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2">
              <ChefHat className="h-8 w-8 text-orange-500" />
              <span className="text-2xl font-bold text-gray-900">CloudKitchen</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              {user ? (
                <>
                  {isAdmin && (
                    <Link href="/admin">
                      <Button variant="outline" size="sm">Admin Dashboard</Button>
                    </Link>
                  )}
                  <Button variant="ghost" onClick={handleSignOut}>Sign Out</Button>
                </>
              ) : (
                <Link href="/auth/login">
                  <Button variant="ghost" size="sm">Admin Login</Button>
                </Link>
              )}
              <Sheet open={isOpen} onOpenChange={setIsOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="relative">
                    <ShoppingCart className="h-5 w-5" />
                    {itemCount > 0 && (
                      <span className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center">
                        {itemCount}
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-full sm:max-w-md">
                  <SheetHeader>
                    <SheetTitle>Your Cart</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 flex flex-col h-[calc(100vh-200px)]">
                    {items.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                        <ShoppingCart className="h-16 w-16 mb-4" />
                        <p>Your cart is empty</p>
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 overflow-auto space-y-4">
                          {items.map((item) => (
                            <div key={`${item.id}-${item.variant}`} className="flex gap-4 border-b pb-4">
                              <img
                                src={item.image || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                                alt={item.name}
                                className="w-20 h-20 rounded-lg object-cover"
                              />
                              <div className="flex-1">
                                <h4 className="font-medium">{item.name}</h4>
                                {item.variant && <p className="text-sm text-gray-500">{item.variant}</p>}
                                <p className="text-orange-500 font-bold">₹{item.price}</p>
                                <div className="flex items-center gap-2 mt-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateQuantity(item.id, item.quantity - 1, item.variant)}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <span className="w-8 text-center">{item.quantity}</span>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updateQuantity(item.id, item.quantity + 1, item.variant)}
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeItem(item.id, item.variant)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          ))}
                        </div>
                        <div className="border-t pt-4 space-y-2">
                          <div className="flex justify-between text-gray-600">
                            <span>Subtotal</span>
                            <span>₹{subtotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-gray-600">
                            <span>Delivery Fee</span>
                            <span>₹50.00</span>
                          </div>
                          <div className="flex justify-between font-bold text-lg">
                            <span>Total</span>
                            <span>₹{(subtotal + 50).toFixed(2)}</span>
                          </div>
                          <Link href="/checkout" className="block">
                            <Button className="w-full bg-orange-500 hover:bg-orange-600">
                              Checkout
                            </Button>
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="relative h-64 bg-gradient-to-r from-orange-500 to-red-500 text-white">
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative container mx-auto px-4 h-full flex flex-col items-center justify-center text-center">
          <UtensilsCrossed className="h-12 w-12 mb-4" />
          <h1 className="text-4xl font-bold mb-2">Our Menu</h1>
          <p className="text-lg opacity-90">Explore our delicious collection of dishes</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-8">
          <div className="grid md:grid-cols-6 gap-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search dishes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={vegFilter} onValueChange={setVegFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Dietary" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="veg">Vegetarian</SelectItem>
                <SelectItem value="non-veg">Non-Vegetarian</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant={showFavorites ? 'default' : 'outline'}
              className={showFavorites ? 'bg-red-500 hover:bg-red-600' : ''}
              onClick={() => setShowFavorites((value) => !value)}
            >
              <Heart className={`mr-2 h-4 w-4 ${showFavorites ? 'fill-white' : ''}`} />
              Favorites
            </Button>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl h-80 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <ChefHat className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-700">No dishes found</h3>
            <p className="text-gray-500">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const cartItem = getCartItem(product.id);
              const displayPrice = product.discount_price || product.price;
              const isFavorite = favoriteIds.includes(product.id);
              const hasReviews = product.review_count > 0 && product.average_rating;

              return (
                <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative">
                    <img
                      src={product.images?.[0] || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                      alt={product.name}
                      className="w-full h-48 object-cover"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="absolute right-3 bottom-3 h-9 w-9 rounded-full p-0"
                      onClick={() => toggleFavorite(product.id)}
                    >
                      <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-700'}`} />
                    </Button>
                    <div className="absolute top-3 left-3 flex gap-2">
                      {product.is_veg && (
                        <Badge className="bg-green-500">
                          <Leaf className="h-3 w-3 mr-1" /> Veg
                        </Badge>
                      )}
                      {product.spicy_level >= 2 && (
                        <Badge className="bg-red-500">
                          <Flame className="h-3 w-3 mr-1" /> Spicy
                        </Badge>
                      )}
                    </div>
                    <div className="absolute top-3 right-3 flex gap-1">
                      {product.is_featured && (
                        <Badge variant="secondary">
                          <Star className="h-3 w-3 mr-1" /> Featured
                        </Badge>
                      )}
                      {product.is_trending && (
                        <Badge variant="secondary">Trending</Badge>
                      )}
                    </div>
                  </div>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <h3 className="text-lg font-semibold">{product.name}</h3>
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Clock className="h-3 w-3" />
                        {product.cooking_time} min
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{product.description}</p>
                    {hasReviews && (
                      <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                        <div className="flex items-center gap-1 text-yellow-500">
                          <Star className="h-4 w-4 fill-yellow-400" />
                          {Number(product.average_rating).toFixed(1)}
                        </div>
                        <span>({product.review_count} reviews)</span>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold text-orange-500">₹{displayPrice}</span>
                      {product.discount_price && (
                        <span className="text-lg text-gray-400 line-through">₹{product.price}</span>
                      )}
                    </div>
                  </CardContent>
                  <CardFooter className="pt-2">
                    {cartItem ? (
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(product.id, cartItem.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center font-medium">{cartItem.quantity}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQuantity(product.id, cartItem.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <span className="font-bold">₹{(cartItem.price * cartItem.quantity).toFixed(2)}</span>
                      </div>
                    ) : (
                      <Button
                        className="w-full bg-orange-500 hover:bg-orange-600"
                        onClick={() => addItem(product)}
                      >
                        Add to Cart
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
