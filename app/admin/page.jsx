'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Package,
  IndianRupee,
  UtensilsCrossed,
  Tags,
  Star,
  Clock,
  CheckCircle,
  TrendingUp,
  Users,
} from 'lucide-react';
import { getDashboardStats } from '@/lib/db';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (error) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="h-32" />
          </Card>
        ))}
      </div>
    );
  }

  const statCards = [
    { label: 'Total Orders', value: stats?.totalOrders || 0, icon: Package, color: 'bg-blue-500' },
    { label: 'Total Revenue', value: `₹${(stats?.totalRevenue || 0).toLocaleString()}`, icon: IndianRupee, color: 'bg-green-500' },
    { label: 'Total Products', value: stats?.totalProducts || 0, icon: UtensilsCrossed, color: 'bg-orange-500' },
    { label: 'Categories', value: stats?.totalCategories || 0, icon: Tags, color: 'bg-purple-500' },
  ];

  const statusCards = [
    { label: 'Pending Orders', value: stats?.orders?.filter(o => o.status === 'pending').length || 0, icon: Clock, color: 'orange' },
    { label: 'Preparing', value: stats?.orders?.filter(o => o.status === 'preparing').length || 0, icon: TrendingUp, color: 'amber' },
    { label: 'On The Way', value: stats?.orders?.filter(o => o.status === 'on_the_way').length || 0, icon: Package, color: 'violet' },
    { label: 'Delivered', value: stats?.orders?.filter(o => o.status === 'delivered').length || 0, icon: CheckCircle, color: 'green' },
  ];

  // Calculate weekly orders
  const getWeeklyOrders = () => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return stats?.orders?.filter(o => new Date(o.created_at) >= weekAgo).length || 0;
  };

  // Calculate monthly revenue
  const getMonthlyRevenue = () => {
    const now = new Date();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const monthlyOrders = stats?.orders?.filter(o => new Date(o.created_at) >= monthAgo) || [];
    return monthlyOrders.reduce((sum, o) => sum + Number(o.total), 0);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-500">Welcome to CloudKitchen Admin Panel</p>
      </div>

      {/* Main Stats */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
                </div>
                <div className={`w-12 h-12 rounded-xl ${stat.color} bg-opacity-10 flex items-center justify-center`}>
                  <stat.icon className="h-6 w-6 text-white" style={{ color: stat.color.replace('bg-', '') }} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Order Status Cards */}
      <Card>
        <CardHeader>
          <CardTitle>Order Status Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4">
            {statusCards.map((stat, index) => (
              <div
                key={index}
                className="p-4 rounded-xl bg-gray-50 border border-gray-100 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 mb-2">
                  <stat.icon className={`h-5 w-5 text-${stat.color}-500`} />
                  <span className="text-gray-600">{stat.label}</span>
                </div>
                <p className={`text-3xl font-bold text-${stat.color}-500`}>{stat.value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-blue-500">{getWeeklyOrders()}</div>
            <p className="text-gray-500 mt-1">Orders this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-green-500">₹{getMonthlyRevenue().toLocaleString()}</div>
            <p className="text-gray-500 mt-1">Revenue this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Reviews</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-purple-500">{stats?.totalReviews || 0}</div>
            <p className="text-gray-500 mt-1">Total customer reviews</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {stats?.orders?.length > 0 ? (
            <div className="space-y-4">
              {stats.orders.slice(0, 5).map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium">Order #{order.order_number || order.id.slice(0, 8)}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold">₹{Number(order.total).toFixed(2)}</span>
                    <Badge
                      className={`${
                        order.status === 'delivered' ? 'bg-green-500' :
                          order.status === 'cancelled' ? 'bg-red-500' :
                            order.status === 'pending' ? 'bg-yellow-500' :
                              'bg-blue-500'
                        }`}
                    >
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No orders yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
