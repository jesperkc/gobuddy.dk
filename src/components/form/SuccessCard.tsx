import { SuccessIcon } from "../icons";

export const SuccessCard = ({ title = "", text = "" }) => {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="border border-ink rounded-none p-6 flex flex-col items-center">
        <SuccessIcon className="mb-3 h-8 w-8 text-ink" />
        {title.length && <h3 className="text-lg font-medium text-ink mb-2">{title}</h3>}
        <p className="text-ink">{text}</p>
      </div>
    </div>
  );
};
