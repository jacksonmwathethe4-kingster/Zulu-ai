export function ownedProjectWhere(userId: string) {
  return { ownerId: userId };
}
