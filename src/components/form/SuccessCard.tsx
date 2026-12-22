import { SuccessIcon } from "../icons";

export const SuccessCard = ({ title = "", text = "" }) => {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-shelduck border border-shelduck rounded-none p-6 flex flex-col items-center">
        <SuccessIcon className="mb-3 h-8 w-8 text-shelduck" />
        {title.length && <h3 className="text-lg font-medium text-rifle mb-2">{title}</h3>}
        <p className="text-rifle">{text}</p>
      </div>
    </div>
  );
};
