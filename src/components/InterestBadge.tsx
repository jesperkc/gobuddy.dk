import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { InterestIcon } from "./InterestIcon";
import React from "react";

const interestBadgeVariants = cva("inline-flex items-center font-medium", {
  variants: {
    variant: {
      default: "border border-ink text-ink",
      shared: "border border-shelduck bg-shelduck text-jungle",
      related: "border border-heath bg-heath text-sienna",
      muted: "border border-rule text-ink-muted",
      red: "border border-chestnut text-chestnut",
    },
    size: {
      sm: "gap-1 px-2.5 py-1 text-xs",
      md: "gap-1.5 px-3 py-1.5 text-sm",
      lg: "flex-col px-3 py-1.5 text-base",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "sm",
  },
});

interface InterestBadgeProps extends VariantProps<typeof interestBadgeVariants> {
  name: string;
  icon?: string | React.ReactNode;
  description?: string;
  className?: string;
}

export function InterestBadge({ name, icon, description, variant, size, className }: InterestBadgeProps) {
  return (
    <span className={cn(interestBadgeVariants({ variant, size }), className)}>
      {size === "lg" ? (
        <>
          <span className="font-medium">{name}</span>
          {description && <span className="opacity-80 mt-0.5">{description}</span>}
        </>
      ) : (
        <>
          {typeof icon === "string"
            ? icon && <InterestIcon icon={icon} size={16} />
            : icon && <span>{icon}</span>}
          {name}
        </>
      )}
    </span>
  );
}
