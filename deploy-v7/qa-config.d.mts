export const ROLES: readonly ["ADMIN", "MANAGER", "EMPLOYEE"];
export function loopbackOrigin(value?: string): string;
export function readAccounts(options?: { env?: Record<string, string | undefined>; directory?: string }): Record<"ADMIN" | "MANAGER" | "EMPLOYEE", { email: string; password: string }>;
export function optionalPositiveId(value: string | undefined, label: string): number | undefined;
