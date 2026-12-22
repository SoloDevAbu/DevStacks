import { drizzle, type RemoteCallback } from "drizzle-orm/pg-proxy"

export interface RecordedQuery {
  sql: string
  params: unknown[]
}

type AnswerQuery = (query: RecordedQuery) => unknown[][]

// db/index.ts reuses globalThis.db when it is set, so queries run against this stand-in and no test
// can reach a real database.
export const installFakeDb = (answer: AnswerQuery = () => []) => {
  const queries: RecordedQuery[] = []
  const callback: RemoteCallback = async (sql, params) => {
    const query = { sql, params }
    queries.push(query)
    return { rows: answer(query) }
  }
  Object.assign(globalThis, { db: drizzle(callback) })
  return queries
}
