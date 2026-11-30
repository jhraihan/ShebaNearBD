import { cn } from '@/lib/cn';

export default function Card({ as: Component = 'div', className, children, ...props }) {
  return (
    <Component className={cn('glass rounded-[1.75rem] p-4 sm:p-6', className)} {...props}>
      {children}
    </Component>
  );
}
