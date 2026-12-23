import { cn } from "@/lib/utils";

interface PageTitleProps {
  children: React.ReactNode;
  className?: string;
}

export function PageTitle({ children, className }: PageTitleProps) {
  return (
    <h1 className={cn("text-5xl leading-none tracking-[-0.015em] text-ink", className)}>
      {children}
    </h1>
  );
}
