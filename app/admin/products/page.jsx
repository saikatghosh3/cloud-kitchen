'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Plus, Pencil, Trash2, Eye, EyeOff, Loader2, Leaf, Flame, Star, TrendingUp, UtensilsCrossed,
  Search, ChevronLeft, ChevronRight,
} from 'lucide-react';
import {
  getAllCategories,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  permanentDeleteProduct,
  generateSlug,
} from '@/lib/db';
import { toast } from 'sonner';

const ITEMS_PER_PAGE = 10;

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    category_id: '',
    price: '',
    discount_price: '',
    images: [''],
    stock_quantity: 10,
    cooking_time: 15,
    calories: 0,
    spicy_level: 0,
    is_veg: true,
    is_featured: false,
    is_trending: false,
    is_recommended: false,
    is_published: true,
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [productsData, categoriesData] = await Promise.all([
        getProducts({ isPublished: undefined }),
        getAllCategories(),
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || product.category_id === categoryFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'published' && product.is_published) ||
      (statusFilter === 'unpublished' && !product.is_published) ||
      (statusFilter === 'deleted' && product.is_deleted);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function openCreateDialog() {
    setSelectedProduct(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      category_id: '',
      price: '',
      discount_price: '',
      images: [''],
      stock_quantity: 10,
      cooking_time: 15,
      calories: 0,
      spicy_level: 0,
      is_veg: true,
      is_featured: false,
      is_trending: false,
      is_recommended: false,
      is_published: true,
    });
    setDialogOpen(true);
  }

  function openEditDialog(product) {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      category_id: product.category_id || '',
      price: product.price.toString(),
      discount_price: product.discount_price?.toString() || '',
      images: product.images?.length > 0 ? product.images : [''],
      stock_quantity: product.stock_quantity,
      cooking_time: product.cooking_time,
      calories: product.calories,
      spicy_level: product.spicy_level,
      is_veg: product.is_veg,
      is_featured: product.is_featured,
      is_trending: product.is_trending,
      is_recommended: product.is_recommended,
      is_published: product.is_published,
    });
    setDialogOpen(true);
  }

  function handleNameChange(name) {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: generateSlug(name),
    }));
  }

  function handleImageChange(index, value) {
    const newImages = [...formData.images];
    newImages[index] = value;
    setFormData((prev) => ({ ...prev, images: newImages }));
  }

  function addImage() {
    setFormData((prev) => ({ ...prev, images: [...prev.images, ''] }));
  }

  function removeImage(index) {
    const newImages = formData.images.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, images: newImages.length > 0 ? newImages : [''] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);

    try {
      const productData = {
        ...formData,
        price: parseFloat(formData.price),
        discount_price: formData.discount_price ? parseFloat(formData.discount_price) : null,
        images: formData.images.filter((img) => img.trim()),
        category_id: formData.category_id || null,
      };

      if (selectedProduct) {
        await updateProduct(selectedProduct.id, productData);
        toast.success('Product updated successfully');
      } else {
        await createProduct(productData);
        toast.success('Product created successfully');
      }
      setDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(permanent = false) {
    if (!selectedProduct) return;

    try {
      if (permanent) {
        await permanentDeleteProduct(selectedProduct.id);
        toast.success('Product permanently deleted');
      } else {
        await deleteProduct(selectedProduct.id);
        toast.success('Product soft deleted');
      }
      setDeleteDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function togglePublish(product) {
    try {
      await updateProduct(product.id, { is_published: !product.is_published });
      toast.success(`Product ${!product.is_published ? 'published' : 'unpublished'}`);
      loadData();
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function toggleFeature(product, feature) {
    try {
      const updates = { [feature]: !product[feature] };
      await updateProduct(product.id, updates);
      loadData();
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-gray-500">Manage your menu items</p>
        </div>
        <Button onClick={openCreateDialog} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="h-4 w-4 mr-2" /> Add Product
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by category" />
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="unpublished">Unpublished</SelectItem>
                <SelectItem value="deleted">Deleted</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-orange-500" />
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="p-12 text-center">
              <UtensilsCrossed className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-700">No products found</h3>
              <p className="text-gray-500 mb-4">Create your first product</p>
              <Button onClick={openCreateDialog} className="bg-orange-500 hover:bg-orange-600">
                <Plus className="h-4 w-4 mr-2" /> Add Product
              </Button>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Image</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Badges</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedProducts.map((product) => (
                    <TableRow key={product.id} className={product.is_deleted ? 'opacity-50' : ''}>
                      <TableCell>
                        <img
                          src={product.images?.[0] || 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'}
                          alt={product.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-xs text-gray-500">{product.slug}</p>
                        </div>
                      </TableCell>
                      <TableCell>{product.categories?.name || '-'}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-bold text-orange-500">₹{product.discount_price || product.price}</p>
                          {product.discount_price && (
                            <p className="text-xs text-gray-400 line-through">₹{product.price}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{product.stock_quantity}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {product.is_veg && (
                            <Badge className="bg-green-500">
                              <Leaf className="h-3 w-3" />
                            </Badge>
                          )}
                          {product.spicy_level >= 2 && (
                            <Badge className="bg-red-500">
                              <Flame className="h-3 w-3" />
                            </Badge>
                          )}
                          {product.is_featured && (
                            <Badge className="bg-yellow-500">
                              <Star className="h-3 w-3" />
                            </Badge>
                          )}
                          {product.is_trending && (
                            <Badge className="bg-purple-500">
                              <TrendingUp className="h-3 w-3" />
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={product.is_published ? 'bg-green-500' : 'bg-gray-400'}>
                          {product.is_published ? 'Published' : 'Unpublished'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => togglePublish(product)}
                            disabled={product.is_deleted}
                          >
                            {product.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditDialog(product)}
                            disabled={product.is_deleted}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedProduct(product);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t">
                  <p className="text-sm text-gray-500">
                    Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{' '}
                    {Math.min(currentPage * ITEMS_PER_PAGE, filteredProducts.length)} of{' '}
                    {filteredProducts.length}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <Button
                          key={page}
                          size="sm"
                          variant={currentPage === page ? 'default' : 'outline'}
                          onClick={() => setCurrentPage(page)}
                          className={currentPage === page ? 'bg-orange-500' : ''}
                        >
                          {page}
                        </Button>
                      );
                    })}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
            <DialogDescription>
              {selectedProduct ? 'Update product details' : 'Create a new menu item'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="slug">Slug</Label>
                  <Input
                    id="slug"
                    value={formData.slug}
                    onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, category_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">Price (₹)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="discount_price">Discount Price (₹)</Label>
                  <Input
                    id="discount_price"
                    type="number"
                    step="0.01"
                    value={formData.discount_price}
                    onChange={(e) => setFormData((prev) => ({ ...prev, discount_price: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <Label>Images</Label>
                {formData.images.map((img, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      value={img}
                      onChange={(e) => handleImageChange(index, e.target.value)}
                      placeholder="Image URL"
                    />
                    {formData.images.length > 1 && (
                      <Button type="button" variant="ghost" onClick={() => removeImage(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addImage}>
                  <Plus className="h-4 w-4 mr-2" /> Add Image
                </Button>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="stock_quantity">Stock Quantity</Label>
                  <Input
                    id="stock_quantity"
                    type="number"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData((prev) => ({ ...prev, stock_quantity: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="cooking_time">Cooking Time (min)</Label>
                  <Input
                    id="cooking_time"
                    type="number"
                    value={formData.cooking_time}
                    onChange={(e) => setFormData((prev) => ({ ...prev, cooking_time: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="calories">Calories</Label>
                  <Input
                    id="calories"
                    type="number"
                    value={formData.calories}
                    onChange={(e) => setFormData((prev) => ({ ...prev, calories: parseInt(e.target.value) || 0 }))}
                  />
                </div>
              </div>

              <div>
                <Label>Spicy Level: {formData.spicy_level}/5</Label>
                <Slider
                  value={[formData.spicy_level]}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, spicy_level: value[0] }))}
                  max={5}
                  step={1}
                />
              </div>

              <div className="flex flex-wrap gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_veg}
                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_veg: checked }))}
                  />
                  <Label>Vegetarian</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_featured}
                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_featured: checked }))}
                  />
                  <Label>Featured</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_trending}
                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_trending: checked }))}
                  />
                  <Label>Trending</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_recommended}
                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_recommended: checked }))}
                  />
                  <Label>Recommended</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_published}
                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_published: checked }))}
                  />
                  <Label>Published</Label>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-orange-500 hover:bg-orange-600">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {selectedProduct ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedProduct?.name}"?
              {selectedProduct?.is_deleted ? ' This will permanently delete the product.' : ' This is a soft delete.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {selectedProduct?.is_deleted ? (
              <AlertDialogAction
                onClick={() => handleDelete(true)}
                className="bg-red-500 hover:bg-red-600"
              >
                Permanently Delete
              </AlertDialogAction>
            ) : (
              <AlertDialogAction onClick={() => handleDelete(false)} className="bg-orange-500 hover:bg-orange-600">
                Delete
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
