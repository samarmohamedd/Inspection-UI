import { UserDto } from '../../services/api-client.generated';

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  roleId: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  roleId: string;
  roleName: string;
  isActive: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  error: string | null;
}

export interface Role {
  id: string;
  name: string;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

// Utility function to convert API UserDto to AuthUser
export function mapUserDtoToAuthUser(userDto: UserDto): AuthUser {
  return {
    id: userDto.id || '',
    fullName: userDto.fullName || '',
    email: userDto.email || '',
    phone: userDto.phone || '',
    roleId: userDto.roleId || '',
    roleName: userDto.roleName || '',
    isActive: userDto.isActive || false
  };
}
