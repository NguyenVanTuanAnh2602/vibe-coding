import { SetMetadata } from '@nestjs/common';

export const IDEMPOTENT_KEY = 'idempotentRoute';
export const Idempotent = () => SetMetadata(IDEMPOTENT_KEY, true);
