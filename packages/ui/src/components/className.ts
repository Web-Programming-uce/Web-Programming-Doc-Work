export function componentClass(base: string, className?: string): string {
  return className ? `${base} ${className}` : base;
}
