interface AlertMessageProps {
  message: string;
  onDismiss?: () => void;
  action?: { label: string; onClick: () => void };
}

const buttonClass =
  "rounded-lg px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600";

/** Warning box for API failures. Only ever receives fixed, user-friendly text. */
export default function AlertMessage({ message, onDismiss, action }: AlertMessageProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex items-start gap-2">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="mt-0.5 size-5 shrink-0"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v4m0 3.5h.01M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
          />
        </svg>
        <p>{message}</p>
      </div>
      {(action || onDismiss) && (
        <div className="flex shrink-0 justify-end gap-2">
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
            >
              {action.label}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className={`${buttonClass} border border-red-200 bg-white text-red-700 hover:bg-red-100`}
            >
              Kapat
            </button>
          )}
        </div>
      )}
    </div>
  );
}
