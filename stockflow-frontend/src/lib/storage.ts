const TOKEN_KEY = "stockflow_token";

export const tokenStorage = {
    get(): string | null {
        return sessionStorage.getItem(TOKEN_KEY);
    },

    set(token: string): void {
        sessionStorage.setItem(TOKEN_KEY, token);
    },

    remove(): void {
        sessionStorage.removeItem(TOKEN_KEY);
    },

    hasToken(): boolean {
        return Boolean(this.get());
    },
};