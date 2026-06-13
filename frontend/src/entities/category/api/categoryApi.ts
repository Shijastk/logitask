import { client } from "@/shared/api";
import { categoryListSchema, type Category } from "../model/schemas";

export async function fetchCategories(signal?: AbortSignal): Promise<Category[]> {
  const { data } = await client.get("/categories", { signal });
  return categoryListSchema.parse(data);
}
