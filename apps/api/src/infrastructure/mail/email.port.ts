export interface SendEmailPayload {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
}

export const EMAIL_PORT = Symbol('EMAIL_PORT');

export interface EmailPort {
  send(payload: SendEmailPayload): Promise<void>;
}
