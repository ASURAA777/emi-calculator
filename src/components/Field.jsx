// Number input paired with a range slider. Both edit the same string value.
export default function Field({
  id, label, value, onChange, onBlur, error, touched,
  min, max, step, prefix, suffix, hint, sliderMin = min, sliderMax = max, minLabel, maxLabel, children,
}) {
  const n = Number(value);
  const sv = Number.isFinite(n) && value !== "" ? Math.min(sliderMax, Math.max(sliderMin, n)) : sliderMin;
  const pct = ((sv - sliderMin) / (sliderMax - sliderMin)) * 100;
  const showError = touched && error;

  return (
    <div className="field">
      <div className="field-head">
        <label htmlFor={id}>{label}</label>
        {children}
      </div>
      <div className={`input-wrap${showError ? " invalid" : ""}`}>
        {prefix && <span className="affix">{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(showError)}
          aria-describedby={showError ? `${id}-err` : hint ? `${id}-hint` : undefined}
        />
        {suffix && <span className="affix">{suffix}</span>}
      </div>
      <input
        className="slider"
        type="range"
        aria-label={`${label} slider`}
        min={sliderMin}
        max={sliderMax}
        step={step}
        value={sv}
        onChange={(e) => onChange(e.target.value)}
        style={{ "--pct": `${pct}%` }}
      />
      {(minLabel || maxLabel) && (
        <div className="slider-labels">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
      {showError ? (
        <p className="error" id={`${id}-err`} role="alert">{error}</p>
      ) : (
        hint && <p className="hint-text" id={`${id}-hint`}>{hint}</p>
      )}
    </div>
  );
}
