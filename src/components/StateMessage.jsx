// One look for loading / error / empty / info states everywhere there is network.
export default function StateMessage({ type = "info", title, children, action }) {
  return (
    <div className={`state state--${type}`} role={type === "error" ? "alert" : "status"}>
      {type === "loading" && <span className="spinner" aria-hidden="true" />}
      <div className="state__body">
        {title && <p className="state__title">{title}</p>}
        {children && <div className="state__text">{children}</div>}
      </div>
      {action && <div className="state__action">{action}</div>}
    </div>
  );
}
