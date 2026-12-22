export const AUTH_EVENTS = {
  PASSWORD_RESET_REQUESTED: 'auth.password-reset-requested',
  ADMIN_USER_INVITED: 'users.admin-invited',
} as const;

export interface PasswordResetRequestedEvent {
  userId: string;
  email: string;
  fullName: string;
  rawToken: string;
  expiresInMinutes: number;
}

export interface AdminUserInvitedEvent {
  userId: string;
  email: string;
  fullName: string;
  rawSetupToken: string;
  expiresInMinutes: number;
}
