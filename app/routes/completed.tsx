import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/PageTitle";
import { CheckCircle } from "lucide-react";
import { SplitScreen } from "../../src/components/SplitScreen";

function Completed() {
  return (
    <SplitScreen>
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 border border-ink rounded-full mb-6">
          <CheckCircle className="w-8 h-8 text-ink" />
        </div>
        <PageTitle>Welcome aboard!</PageTitle>
        <p className="text-lg text-ink-muted mb-6">Thanks for sharing your details with us. We're excited to have you here!</p>
      </div>
    </SplitScreen>
  );
}

export const Route = createFileRoute("/completed")({
  component: Completed,
});
