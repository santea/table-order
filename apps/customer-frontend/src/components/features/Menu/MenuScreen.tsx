'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSession } from '@/context'
import { API } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { MenuItem, Category } from '@/types'
import Link from 'next/link'

export function MenuScreen() {
  const { session } = useSession()
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>()

  const { data, isLoading, error } = useQuery<{ menus: MenuItem[]; categories: Category[] }>({
    queryKey: ['menus', session.storeId],
    queryFn: async () => {
      const result = await API.menus.list(session.storeId || '')
      return result as { menus: MenuItem[]; categories: Category[] }
    },
    enabled: !!session.storeId,
  })

  if (!session.sessionId) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 dark:text-gray-400 mb-4">Session not initialized</p>
        <Link href="/init" passHref>
          <Button>Return to Setup</Button>
        </Link>
      </div>
    )
  }

  if (isLoading) return <div className="text-center py-8">Loading menu...</div>
  if (error) return <div className="text-center py-8 text-error">Error loading menu</div>

  const menus = (data?.menus as MenuItem[]) || []
  const categories = (data?.categories as Category[]) || []

  const filteredMenus = selectedCategory
    ? menus.filter((m) => m.categoryId === selectedCategory)
    : menus

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Menu</h2>

      {categories.length > 0 && (
        <div className="mb-6">
          <select
            value={selectedCategory || ''}
            onChange={(e) => setSelectedCategory(e.target.value || undefined)}
            className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700"
            data-testid="category-filter"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMenus.map((item) => (
          <div
            key={item.id}
            className="border rounded-lg p-4 dark:border-gray-700 hover:shadow-lg transition-shadow"
            data-testid={`menu-item-${item.id}`}
          >
            {item.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-full h-40 object-cover rounded-lg mb-3"
              />
            )}
            <h3 className="font-bold text-lg">{item.name}</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">{item.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-primary font-bold text-lg">${item.price}</span>
              {item.available && (
                <Link href={`/menu/${item.id}`} passHref>
                  <Button size="sm">Add to Cart</Button>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-6 left-4 right-4">
        <Link href="/cart" passHref>
          <Button fullWidth size="lg" data-testid="cart-link">
            Go to Cart
          </Button>
        </Link>
      </div>
    </div>
  )
}
