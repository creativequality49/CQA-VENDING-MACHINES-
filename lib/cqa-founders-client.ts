export async function checkFoundingMachineAccess(businessId: string, token: string, machineId?: string) {
  if (!token) return false;
  const query = new URLSearchParams({ businessId });
  if (machineId) query.set("machineId", machineId);
  try {
    const response = await fetch(`/api/owner/founding-access?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return response.ok && (await response.json()).active === true;
  } catch {
    return false;
  }
}
