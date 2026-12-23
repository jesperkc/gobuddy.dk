import { ErrorIcon } from "../icons";

export const ErrorCard = ({ title = "Der skete en fejl", text = "" }) => {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-heath border border-chestnut/40 rounded-none p-6 flex flex-col items-center">
        <ErrorIcon className="mb-3 h-8 w-8 text-chestnut" />
        <h3 className="text-lg font-medium text-chestnut mb-2">{title}</h3>
        <p className="text-chestnut">{text}</p>
      </div>
    </div>
  );
};
