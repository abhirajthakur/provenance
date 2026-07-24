export function DegradedBanner({ unavailableSources }: { unavailableSources: string[] }) {
  return (
    <div className="banner-warning">
      ⚠️ Partial results — the following sources were unavailable: {unavailableSources.join(", ")}
    </div>
  );
}
