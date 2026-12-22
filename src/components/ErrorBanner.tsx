interface ErrorBannerProps {
  message: string | null;
}

export function ErrorBanner({ message }: ErrorBannerProps) {
  if (!message) return null;
  return (
    <div role="alert" className="bg-heath text-chestnut p-4 rounded-none mb-6">
      {message}
    </div>
  );
}
