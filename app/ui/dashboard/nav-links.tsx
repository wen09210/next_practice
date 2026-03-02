'use client';

import React from 'react';

import {
  UserGroupIcon,
  HomeIcon,
  DocumentDuplicateIcon,
  StarIcon as StarIconOutline,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

// Map of links to display in the side navigation.
// Depending on the size of the application, this would be stored in a database.
const links = [
  { name: 'Home', href: '/dashboard', icon: HomeIcon },
  {
    name: 'Invoices',
    href: '/dashboard/invoices',
    icon: DocumentDuplicateIcon,
  },
  { name: 'Customers', href: '/dashboard/customers', icon: UserGroupIcon },
  { name: 'TestAi', href: '/dashboard/testAi', icon: UserGroupIcon },
];

interface LinkItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function NavLinks() {
  const pathname = usePathname();
  const [favorites, setFavorites] = React.useState<string[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    // load favorites when component mounts
    fetch('/api/favorites')
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('not authorized');
      })
      .then((data: { href: string }[]) => {
        setFavorites(data.map((f) => f.href));
      })
      .catch(() => {
        // ignore (probably not logged in)
      })
      .finally(() => setLoaded(true));
  }, []);

  const toggleFavorite = async (link: LinkItem) => {
    const isFav = favorites.includes(link.href);
    try {
      if (isFav) {
        await fetch(`/api/favorites?href=${encodeURIComponent(link.href)}`, {
          method: 'DELETE',
        });
        setFavorites((prev) => prev.filter((h) => h !== link.href));
      } else {
        await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: link.name, href: link.href }),
        });
        setFavorites((prev) => [...prev, link.href]);
      }
    } catch {
      // ignore errors for now
    }
  };

  return (
    <>
      {links.map((link) => {
        const LinkIcon = link.icon;
        const isFav = favorites.includes(link.href);
        return (
          <div
            key={link.name}
            className="flex items-center space-x-1 w-full"
          >
            <Link
              href={link.href}
              className={clsx(
                'w-full flex h-[48px] grow items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-sky-100 hover:text-blue-600 md:flex-none md:justify-start md:p-2 md:px-3',
                {
                  'bg-sky-100 text-blue-600': pathname === link.href,
                },
              )}
            >
              <LinkIcon className="w-6" />
              <p className="hidden md:block">{link.name}</p>
          
            {loaded && (
              <button
                aria-label={isFav ? '取消收藏' : '加入我的最愛'}
                onClick={() => toggleFavorite(link)}
                className="p-1 hover:text-yellow-500"
              >
                {isFav ? (
                  <StarIconSolid className="w-4 text-yellow-400" />
                ) : (
                  <StarIconOutline className="w-4" />
                )}
              </button>
              )}
                </Link>
          </div>
        );
      })}
    </>
  );
}
