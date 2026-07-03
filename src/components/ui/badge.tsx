import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[rgba(139,92,246,.4)] [&_svg]:size-3 [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default:
          "border-transparent text-[#0a0118] [background:linear-gradient(120deg,#a78bfa,#22d3ee)]",
        gradient:
          "border-transparent text-[#0a0118] shadow-[0_0_16px_-6px_rgba(167,139,250,.7)] [background:linear-gradient(120deg,#a78bfa,#22d3ee)]",
        secondary:
          "border-[rgba(139,92,246,.18)] text-[rgba(224,214,255,.85)] [background:rgba(139,92,246,.12)]",
        outline:
          "border-[rgba(139,92,246,.25)] text-[rgba(196,181,253,.8)] [background:transparent]",
        glass:
          "border-[rgba(139,92,246,.2)] text-[#f0ebff] backdrop-blur-md [background:rgba(255,255,255,.04)]",
        success:
          "border-[rgba(74,222,128,.3)] text-[#4ade80] [background:rgba(74,222,128,.12)]",
        warning:
          "border-[rgba(251,191,36,.3)] text-[#fbbf24] [background:rgba(251,191,36,.12)]",
        destructive:
          "border-[rgba(248,113,113,.3)] text-[#f87171] [background:rgba(248,113,113,.12)]",
        ai:
          "border-[rgba(139,92,246,.22)] text-[rgba(196,181,253,.9)] [background:rgba(139,92,246,.12)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }