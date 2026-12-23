export const SESSION_RECHECK_MS = 60_000;

interface SessionIdentity {
    id: number;
    role: string;
    active: boolean;
}

export function isValidSessionUser(user: SessionIdentity | null | undefined): boolean {
    return !!user && Number.isSafeInteger(user.id) && user.id > 0 &&
        user.active === true &&
        (user.role === "ROLE_ADMIN" || user.role === "ROLE_MANAGER" || user.role === "ROLE_EMPLOYEE");
}

export function sameIdentity(previous: SessionIdentity, next: SessionIdentity): boolean {
    return previous.id === next.id && previous.role === next.role;
}

export function isCurrentSession(
    expectedVersion: number, currentVersion: number,
    expectedToken: string, currentToken: string | null | undefined,
): boolean {
    return expectedVersion === currentVersion && expectedToken === currentToken;
}

export function shouldRecheckSession(lastVerifiedAt: number, now: number, visible: boolean): boolean {
    return visible && now - lastVerifiedAt >= SESSION_RECHECK_MS;
}
