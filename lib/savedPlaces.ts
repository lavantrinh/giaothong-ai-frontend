export const savedPlaceTypes = ["home", "work", "school", "hospital", "other"] as const
export type SavedPlaceType = (typeof savedPlaceTypes)[number]

export type SavedPlace = {
  id: string
  name: string
  latitude: number
  longitude: number
  address: string
  type: SavedPlaceType
}

export type SavedPlaceInput = Omit<SavedPlace, "id">