"use client"
import { useFormStatus } from "react-dom"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { type VariantProps } from "class-variance-authority"
import { buttonVariants } from "./button-variants"
import { cn } from "cn"


function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  // inside a submitting server-action form, a submit button disables itself so it can't be double-clicked
  const { pending } = useFormStatus()
  const busy = pending && props.type !== "button"
  return (
    <ButtonPrimitive
      data-slot="button"
      aria-busy={busy || undefined}
      disabled={busy || props.disabled}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
