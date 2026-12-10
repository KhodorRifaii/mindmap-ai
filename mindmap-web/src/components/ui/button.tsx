import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-3 focus-visible:ring-[rgba(139,92,246,.4)] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "text-[#0a0118] font-semibold shadow-[0_0_24px_-8px_rgba(167,139,250,.55)] hover:brightness-110 [background:linear-gradient(120deg,#a78bfa,#22d3ee)]",
        gradient:
          "text-[#0a0118] font-semibold shadow-[0_0_28px_-6px_rgba(167,139,250,.7)] hover:brightness-110 [background:linear-gradient(120deg,#a78bfa,#22d3ee)]",
        glass:
          "text-[#f0ebff] border-[rgba(139,92,246,.22)] backdrop-blur-md hover:border-[rgba(139,92,246,.45)] [background:rgba(255,255,255,.04)]",
        outline:
          "text-[rgba(196,181,253,.85)] border-[rgba(139,92,246,.22)] hover:border-[rgba(139,92,246,.45)] hover:text-[#f0ebff] [background:rgba(255,255,255,.03)]",
        secondary:
          "text-[rgba(224,214,255,.9)] border-[rgba(139,92,246,.16)] hover:bg-[rgba(139,92,246,.16)] [background:rgba(139,92,246,.1)]",
        ghost:
          "text-[rgba(196,181,253,.7)] hover:text-[#f0ebff] hover:bg-[rgba(139,92,246,.12)]",
        destructive:
          "text-[#f87171] border-[rgba(248,113,113,.25)] hover:bg-[rgba(248,113,113,.18)] [background:rgba(248,113,113,.1)]",
        link:
          "text-[#a78bfa] underline-offset-4 hover:underline hover:text-[#c4b5fd]",
        // Redesign preview variants (tokens scoped to .rd in globals.css)
        ink:
          "bg-rd-cobalt text-rd-on-cobalt font-semibold shadow-none hover:bg-rd-cobalt-hover focus-visible:ring-0",
        paper:
          "bg-rd-surface text-rd-ink border-rd-line hover:border-rd-ink focus-visible:ring-0",
        quiet:
          "text-rd-soft hover:text-rd-ink hover:bg-rd-sunk focus-visible:ring-0",
      },
      size: {
        default: "h-9 gap-1.5 px-4",
        xs: "h-6 gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-md px-2.5 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 px-6 text-[0.95rem]",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-md",
        "icon-lg": "size-11",
      },
      glow: {
        true: "shadow-[0_0_30px_-4px_rgba(167,139,250,.8)]",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      glow: false,
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  glow = false,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, glow, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }