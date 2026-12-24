import { forwardRef } from 'react';

const styles = {
  primary: 'app-primary border border-transparent',
  secondary: 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] hover:bg-[var(--color-surface-muted)]',
  ghost: 'bg-transparent text-[var(--color-text)] border border-transparent hover:bg-[var(--color-surface-muted)]'
};

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-[15px]'
};

const Button = forwardRef(({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}, ref) => (
  <button
    ref={ref}
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition disabled:pointer-events-none disabled:opacity-50 ${styles[variant]} ${sizes[size]} ${className}`}
    {...props}
  />
));

Button.displayName = 'Button';

export default Button;
