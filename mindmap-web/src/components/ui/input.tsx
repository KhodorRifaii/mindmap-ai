import * as React from "react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg px-3.5 py-2 text-base transition-all md:text-sm",
          "border border-[rgba(139,92,246,.18)] [background:rgba(255,255,255,.03)] text-[#f0ebff]",
          "placeholder:text-[rgba(196,181,253,.35)]",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#f0ebff]",
          "focus-visible:outline-none focus-visible:border-[rgba(139,92,246,.5)] focus-visible:ring-[3px] focus-visible:ring-[rgba(139,92,246,.15)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-[invalid=true]:border-[rgba(248,113,113,.5)] aria-[invalid=true]:ring-[rgba(248,113,113,.15)]",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }