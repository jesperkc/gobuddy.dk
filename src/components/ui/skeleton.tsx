export const Skeleton = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div className={`animate-pulse bg-fog rounded ${className || ""}`} {...props}>
      {children}
    </div>
  );
};
