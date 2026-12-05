import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-blue-400/30 shadow-[0_6px_20px_-6px_rgba(37,99,235,0.65)] hover:from-blue-500 hover:to-cyan-500 active:scale-[0.99]',
  secondary:
    'bg-white/6 text-slate-100 border-white/15 hover:bg-white/12 hover:border-white/25 active:scale-[0.99]',
  ghost:
    'bg-transparent text-slate-300 border-transparent hover:bg-white/8 hover:text-white',
  danger:
    'bg-rose-600/90 text-white border-rose-400/30 hover:bg-rose-500 active:scale-[0.99]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'min-h-[36px] px-3 text-xs font-medium rounded-xl',
  md: 'min-h-[44px] px-4 text-sm font-medium rounded-xl',
  lg: 'min-h-[48px] px-5 text-sm font-semibold rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:pointer-events-none disabled:opacity-45 cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
