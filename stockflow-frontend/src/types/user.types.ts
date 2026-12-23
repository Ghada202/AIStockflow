import type { ISODateTime } from "./common.types";
import type { RoleName } from "./auth.types";

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangeRoleRequest {
  role: RoleName;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
}

export interface UserRequest {
  fullName: string;
  email: string;
  password: string;
  role: RoleName;
}

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: RoleName;
  active: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
