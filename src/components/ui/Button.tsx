import { type ButtonHTMLAttributes, type ReactNode, forwardRef } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  children?: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-indigo-600 text-white hover:bg-indigo-500 active:bg-indigo-700 ' +
    'focus-visible:ring-indigo-500/40 shadow-sm shadow-indigo-900/30',
  secondary:
    'bg-gray-700/60 text-gray-200 hover:bg-gray-600/70 active:bg-gray-700 ' +
    'focus-visible:ring-gray-500/30 border border-gray-600/40',
  ghost:
    'bg-transparent text-gray-400 hover:text-gray-100 hover:bg-white/[0.06] ' +
    'active:bg-white/[0.1] focus-visible:ring-gray-500/30',
  danger:
    'bg-red-600/90 text-white hover:bg-red-500 active:bg-red-700 ' +
    'focus-visible:ring-red-500/40',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-7 text-xs gap-1.5 px-2 rounded-md',
  md: 'h-8 text-sm gap-2 px-3 rounded-md',
  lg: 'h-10 text-sm gap-2 px-4 rounded-lg',
};

const iconOnlySize: Record<ButtonSize, string> = {
  sm: 'h-7 w-7 rounded-md',
  md: 'h-8 w-8 rounded-md',
  lg: 'h-10 w-10 rounded-lg',
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', icon, children, className = '', disabled, ...rest }, ref) => {
    const isIconOnly = icon && !children;

    const base =
      'inline-flex items-center justify-center font-medium select-none ' +
      'transition-all duration-150 ease-out cursor-pointer ' +
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-gray-950 ' +
      'disabled:opacity-40 disabled:pointer-events-none';

    const sizeClass = isIconOnly ? iconOnlySize[size] : sizeStyles[size];

    return (
      <button
        ref={ref}
        className={`${base} ${variantStyles[variant]} ${sizeClass} ${className}`}
        disabled={disabled}
        {...rest}
      >
        {icon && <span className="flex items-center justify-center shrink-0">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
export type { ButtonProps, ButtonVariant, ButtonSize };
