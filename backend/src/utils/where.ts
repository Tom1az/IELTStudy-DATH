// Building WHERE clauses from optional filters.
import { all, and } from "@prisma/orm-postgres/orm-client";

type Condition = Parameters<typeof and>[number];

// AND of the conditions that are given. A filter that wasn't requested passes `undefined` or
// `false` (e.g. `status && c.status.eq(status)`) and is left out; with none left, every row matches.
export const allOf = (...conditions: Array<Condition | undefined | null | false | "">) => {
  const given = conditions.filter((c): c is Condition => Boolean(c));
  return given.length === 0 ? all() : and(...given);
};
