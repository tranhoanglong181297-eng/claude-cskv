import { z } from "zod"

/** Optional fields may be stored as null (Excel import); accept it on edit. */
export const nullAsMissing = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === null ? undefined : value), schema)
