import { Beef, Beer, CupSoda, Fish, IceCreamCone, Shapes, type LucideIcon } from 'lucide-react'
import type { Category } from '@/lib/splitbite'

const icons: Record<Category, LucideIcon> = {
  seafood: Fish,
  alcohol: Beer,
  meat: Beef,
  'soft-drinks': CupSoda,
  desserts: IceCreamCone,
  other: Shapes,
}

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = icons[category]
  return <Icon className={className} aria-hidden="true" />
}
