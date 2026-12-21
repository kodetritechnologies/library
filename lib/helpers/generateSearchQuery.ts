export default function generateSearchQuery(
  search: string | null,
  additionalKeys: string[] = []
) {
  if (!search || !search.trim()) return {};

  const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keys = Array.from(
    new Set(["title", "name", "email", "phone", ...additionalKeys])
  );

  return {
    $or: keys.map((key) => ({
      [key]: { $regex: escaped, $options: "i" },
    })),
  };
}
