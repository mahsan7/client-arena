import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-brand-500 text-on-accent hover:bg-brand-400 shadow-[0_0_24px_-6px_rgb(255_138_42/0.6)]",
        secondary: "bg-ink-800 text-ink-100 hover:bg-ink-700 border border-ink-700",
        outline: "border border-ink-600 bg-transparent text-ink-100 hover:bg-ink-800",
        ghost: "text-ink-300 hover:bg-ink-800 hover:text-ink-100",
        violet: "bg-violet-500/90 text-white hover:bg-violet-400",
        danger: "bg-rose-500/15 text-rose-200 border border-rose-500/40 hover:bg-rose-500/25",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
