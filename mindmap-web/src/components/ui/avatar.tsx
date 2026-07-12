"use client"

import * as React from "react"
import * as AvatarPrimitive from "@radix-ui/react-avatar"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const avatarVariants = cva(
  "relative flex shrink-0 overflow-hidden rounded-full transition-all duration-300",
  {
    variants: {
      size: {
        xs: "h-6 w-6 text-[10px]",
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-14 w-14 text-base",
        xl: "h-20 w-20 text-xl",
      },
      ring: {
        none: "",
        solid: "ring-2 ring-offset-2 ring-offset-background",
        gradient: "",
      },
      glow: {
        true: "",
        false: "",
      },
    },
    defaultVariants: { size: "md", ring: "none", glow: false },
  }
)

type AvatarProps = React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> &
  VariantProps<typeof avatarVariants> & {
    status?: "online" | "offline" | "busy" | "away" | null
  }

const statusColors: Record<string, string> = {
  online: "#4ade80",
  offline: "rgba(148,163,184,.7)",
  busy: "#f87171",
  away: "#fbbf24",
}

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  AvatarProps
>(({ className, size, ring, glow, status, ...props }, ref) => {
  const gradientRing = ring === "gradient"
  return (
    <span className="relative inline-flex">
      {gradientRing && (
        <span
          aria-hidden
          className="absolute -inset-[2px] rounded-full"
          style={{
            background: "linear-gradient(120deg,#a78bfa,#22d3ee)",
            padding: 2,
          }}
        />
      )}
      <AvatarPrimitive.Root
        ref={ref}
        className={cn(
          avatarVariants({ size, ring, glow }),
          gradientRing && "relative z-[1]",
          ring === "solid" && "ring-primary/60",
          className
        )}
        style={{
          ...(glow ? { boxShadow: "0 0 18px -4px rgba(167,139,250,.6)" } : {}),
          ...(gradientRing ? { border: "2px solid #050410" } : {}),
        }}
        {...props}
      />
      {status && (
        <span
          className="absolute bottom-0 right-0 z-[2] block rounded-full"
          style={{
            width: "28%",
            height: "28%",
            minWidth: 8,
            minHeight: 8,
            background: statusColors[status] ?? statusColors.offline,
            border: "2px solid #050410",
            boxShadow: status === "online" ? "0 0 8px rgba(74,222,128,.8)" : "none",
          }}
        />
      )}
    </span>
  )
})
Avatar.displayName = AvatarPrimitive.Root.displayName

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square h-full w-full object-cover", className)}
    {...props}
  />
))
AvatarImage.displayName = AvatarPrimitive.Image.displayName

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center rounded-full font-semibold",
      className
    )}
    style={{
      background: "linear-gradient(120deg,#a78bfa,#22d3ee)",
      color: "#0a0118",
    }}
    {...props}
  />
))
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName

export { Avatar, AvatarImage, AvatarFallback, avatarVariants }