'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, ChefHat, ClipboardList } from 'lucide-react';

function OrdersContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get('order');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <ChefHat className="h-8 w-8 text-orange-500" />
            <span className="text-2xl font-bold text-gray-900">CloudKitchen</span>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-16">
        <Card className="mx-auto max-w-xl text-center shadow-sm">
          <CardHeader>
            {orderNumber ? (
              <CheckCircle className="mx-auto mb-4 h-16 w-16 text-green-500" />
            ) : (
              <ClipboardList className="mx-auto mb-4 h-16 w-16 text-orange-500" />
            )}
            <CardTitle className="text-2xl">
              {orderNumber ? 'Order placed successfully' : 'Orders are managed by admin'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {orderNumber ? (
              <div className="space-y-2">
                <p className="text-gray-600">Your order number is</p>
                <p className="rounded-lg bg-orange-50 px-4 py-3 text-xl font-bold text-orange-600">
                  {orderNumber}
                </p>
                <p className="text-sm text-gray-500">
                  We will prepare your food and contact you using the phone number from checkout.
                </p>
              </div>
            ) : (
              <p className="text-gray-600">
                Customers can place orders directly from the menu without logging in.
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link href="/menu">
                <Button className="w-full bg-orange-500 hover:bg-orange-600 sm:w-auto">
                  Back to Menu
                </Button>
              </Link>
              <Link href="/">
                <Button variant="outline" className="w-full sm:w-auto">
                  Home
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersContent />
    </Suspense>
  );
}
