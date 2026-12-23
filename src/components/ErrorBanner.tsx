interface ErrorBannerProps {
  message: string | null;
}

export function ErrorBanner({ message }: ErrorBannerProps) {
  if (!message) return null;
  return (
    <div role="alert" className="border border-chestnut p-4 mb-6 font-medium text-chestnut">
      {message}
    </div>
  );
}
