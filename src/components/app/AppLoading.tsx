export function AppLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="ld" role="status" aria-live="polite" aria-busy="true">
      <div className="ld-bar" aria-hidden="true">
        <i />
      </div>
      <p className="sm">{label}</p>
      <div className="ld-skel" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
