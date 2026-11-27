import "./BrandLoader.css";

const BARS = [0, 1, 2, 3, 4, 5, 6];

export default function BrandLoader({
  label = "Loading SANGEET...",
  compact = false,
}) {
  return (
    <div
      className={`sangeet-loader${compact ? " sangeet-loader--compact" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="sangeet-loader__mark" aria-hidden="true">
        <div className="sangeet-loader__equalizer">
          {BARS.map((bar) => (
            <span
              className="sangeet-loader__bar"
              key={bar}
              style={{ "--bar-index": bar }}
            />
          ))}
        </div>
      </div>

      {!compact && <div className="sangeet-loader__brand">SANGEET</div>}
      <div className="sangeet-loader__label">{label}</div>
      <div className="sangeet-loader__track" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
