export type UserRole = 'USER' | 'ADMIN';

/** Core User domain entity. */
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

/** Public-safe user projection returned to API clients. */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
