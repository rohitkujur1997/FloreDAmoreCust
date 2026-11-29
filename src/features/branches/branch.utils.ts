export type Branch = { businessId: string; name: string; address: string; active: boolean };
export const TEST_BRANCH_ID = "flore-damore";
export function readBranch(id: string, data: Record<string, unknown>): Branch | null {
  if (data.businessId && data.businessId !== id) return null;
  return { businessId: id, name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : id, address: typeof data.address === "string" ? data.address : "", active: data.active === true };
}
export function menuBranches(branches: Branch[]) {
  return branches.filter(branch => branch.active && branch.businessId !== TEST_BRANCH_ID).sort((a, b) => a.name.localeCompare(b.name));
}
export function receiptBranchName(branches: Branch[], businessId: string) {
  if (businessId === TEST_BRANCH_ID) return "Flore D’Amore · Test branch";
  return branches.find(branch => branch.businessId === businessId)?.name ?? businessId;
}

export const testingBranch: Branch = { businessId: TEST_BRANCH_ID, name: 'Flore D’Amore · Testing', address: 'Developer test menu', active: true };
export function selectedMenuBranch(branches: Branch[], selectedId: string | null, testing: boolean): Branch | null {
  if (testing && selectedId === TEST_BRANCH_ID) return testingBranch;
  const real = menuBranches(branches);
  return real.find(branch => branch.businessId === selectedId) ?? real[0] ?? null;
}
