import { OccupancyMeter } from "./OccupancyMeter";
import { FacilityBadges } from "./FacilityBadges";

export function SafePlaceCard({ place }: { place: any }) {
  return (
    <article style={{ padding: 16, borderBottom: "1px solid #ccc" }}>
      <h3 style={{ marginTop: 0 }}>{place.name}</h3>
      <OccupancyMeter capacity={place.capacity} current={place.current_occupancy} available={place.available} />
      <FacilityBadges description={place.facilities_description} />
    </article>
  );
}
