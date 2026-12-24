/**
 * Example content for Locations — Neighbourhood Model: the Hotel Ostrel, a made-up small hotel in Fennmoor, a made-up
 * riverside district, and six places near it. Every name is invented and the district is drawn in `example-area.ts`,
 * so there is no map data and no licence question. The minutes agree with the walks the pattern draws, at about 80 m
 * a minute (`npm run check` measures them).
 */
import { LocationsNeighbourhoodModel, type NeighbourhoodPlace, type NeighbourhoodPoint } from "./LocationsNeighbourhoodModel";
import { area, hotel } from "./example-area";

export const meta = {
  type: "Locations",
  name: "Locations — Neighbourhood Model",
  purpose: "What's around a business: a list of nearby places beside an architect's 3D model of the streets; choose one and the walk there draws itself from the door.",
};

const directions = (to: string) => `https://maps.example.com/directions?from=Hotel+Ostrel&to=${encodeURIComponent(to)}`;

/** The hotel's front door, on Long Street. */
export const door: NeighbourhoodPoint = [-42, 8];

export const places: NeighbourhoodPlace[] = [
  {
    id: "market",
    name: "Fennmoor Market Hall",
    kind: "Food market",
    minutes: { walk: 2 },
    text: "Forty stalls under one roof, open until four. Go early for the cheese counter and stay for lunch on the square.",
    position: [28, 93],
    directions: directions("Fennmoor Market Hall"),
  },
  {
    id: "bakery",
    name: "Tarn & Rye",
    kind: "Bakery",
    minutes: { walk: 2 },
    text: "The bread on our breakfast table comes from here. The cardamom buns are out at eight and gone by ten.",
    position: [-141, -46.5],
    directions: directions("Tarn & Rye"),
  },
  {
    id: "park",
    name: "Osier Park Café",
    kind: "Park and café",
    minutes: { walk: 3, drive: 2 },
    text: "Coffee at the park gate, with a lawn that gets the sun until evening. Ask us for a picnic blanket.",
    position: [-18, -127],
    directions: directions("Osier Park Café"),
  },
  {
    id: "station",
    name: "Millgate Station",
    kind: "Tram and train",
    minutes: { walk: 4, drive: 2 },
    text: "Trams to the centre every six minutes, and the airport train twice an hour. We can carry your bags over.",
    position: [-64, 181],
    directions: directions("Millgate Station"),
  },
  {
    id: "theatre",
    name: "The Salt Theatre",
    kind: "Theatre",
    minutes: { walk: 3, drive: 2 },
    text: "New plays in an old salt store on the quay. Curtain is at half past seven, so dinner here at six works well.",
    position: [178, -26],
    directions: directions("The Salt Theatre"),
  },
  {
    id: "museum",
    name: "Glasswright Museum",
    kind: "Museum",
    minutes: { walk: 5, drive: 3 },
    text: "Three floors of glass over the bridge, with a furnace you can watch on Saturdays. Closed on Mondays.",
    position: [334, 74],
    directions: directions("Glasswright Museum"),
  },
];

export default function Example() {
  return (
    <LocationsNeighbourhoodModel
      eyebrow="Around the hotel"
      heading="Fennmoor starts at our front door."
      business={{ name: "Hotel Ostrel", position: door, building: hotel }}
      places={places}
      area={area}
      accent={5}
      description="A model of the streets round the Hotel Ostrel, which stands on Long Street beside the market square. The park is to the south, the station to the north, and the river and its bridge to the east."
    />
  );
}
