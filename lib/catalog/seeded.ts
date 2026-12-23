// Tools we added to the catalog ourselves belong to nobody. Once a company claims one it has a
// submitter and is a listing like any other.
export const isSeededListing = ({
  submitterId,
}: {
  submitterId: string | null
}): boolean => submitterId === null
