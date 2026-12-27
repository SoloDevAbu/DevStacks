import { eq } from "drizzle-orm"
import { db } from "@/db"
import { users } from "@/db/schema"

export const getUserContact = async (userId: string) => {
  const [user] = await db
    .select({ email: users.email, username: users.username, name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
  return user ?? null
}
