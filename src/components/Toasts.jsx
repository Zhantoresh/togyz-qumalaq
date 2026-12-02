import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectToasts, toastDismissed } from "../features/ui/toastsSlice.js";
import { useTranslation } from "../hooks/useTranslation.js";

function Toast({ toast }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastDismissed(toast.id)), toast.duration);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id, toast.duration]);

  return (
    <div className={`toast toast--${toast.kind}`} role={toast.kind === "error" ? "alert" : "status"}>
      {toast.icon && (
        <span className="toast__icon" aria-hidden="true">
          {toast.icon}
        </span>
      )}
      <p>
        {toast.kind === "achievement" && <small>{t("achievements.unlocked")}</small>}
        {t(toast.key, toast.params)}
      </p>
      <button type="button" className="toast__close" onClick={() => dispatch(toastDismissed(toast.id))} aria-label={t("common.close")}>
        ×
      </button>
    </div>
  );
}

export default function Toasts() {
  const toasts = useSelector(selectToasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
