import { asc, desc, gt, type AnyColumn } from "drizzle-orm"

// Lists the rows after the current one by id, then wraps to the start. Taking the first N of this
// order gives every row in a group of more than N exactly N inbound links, and the result only
// changes when a neighbour is added or removed.
export const rotateAfter = (idColumn: AnyColumn, currentId: string) => [
  desc(gt(idColumn, currentId)),
  asc(idColumn),
]
