import { cn } from '@/lib/utils'
import type { Friend } from '@/lib/splitbite'

type AvatarProps = {
  friend: Friend
  size?: 'sm' | 'md' | 'lg'
  className?: string
  decorative?: boolean
}

const sizes = {
  sm: 'size-8',
  md: 'size-11',
  lg: 'size-14',
}

export function Avatar({ friend, size = 'md', className, decorative = false }: AvatarProps) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 overflow-hidden rounded-full bg-muted ring-4 ring-card',
        sizes[size],
        className,
      )}
    >
      <img
        src={friend.avatar}
        alt={decorative ? '' : friend.name}
        className="size-full object-cover"
        loading="lazy"
        decoding="async"
      />
    </span>
  )
}
