import bcryptjs from 'bcryptjs';
import type { IPasswordHasher } from '../../application/ports/IPasswordHasher.js';

/** bcrypt-backed IPasswordHasher. The cost factor is read from BCRYPT_ROUNDS
 * (default 10). */
export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly rounds = Number(process.env.BCRYPT_ROUNDS ?? 10)) {}

  async hash(plain: string): Promise<string> {
    return bcryptjs.hash(plain, this.rounds);
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    return bcryptjs.compare(plain, hash);
  }
}
