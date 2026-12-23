
export enum RoleName {
  ADMIN = "ROLE_ADMIN",
  MANAGER = "ROLE_MANAGER",
  EMPLOYEE = "ROLE_EMPLOYEE",
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  userId: number;
  fullName: string;
  email: string;
  role: RoleName;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser { id: number; fullName: string; email: string; role: RoleName; active: boolean; }

export interface JwtPayload { sub: string; userId: number; role: RoleName; iss: string; jti: string; iat: number; exp: number; }
