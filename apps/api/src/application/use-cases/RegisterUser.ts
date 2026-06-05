import type { RegisterInput } from '@marketplace/shared';
import { User } from '../../domain/entities/User.js';
import { EmailAlreadyInUseError } from '../../domain/errors/index.js';
import type { IUserRepository } from '../ports/IUserRepository.js';
import type { IPasswordHasher } from '../ports/IPasswordHasher.js';

/** Registers a new account: ensures the email is free, hashes the password
 * (via the hasher port), and persists the user. */
export class RegisterUserUseCase {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  async execute(input: RegisterInput): Promise<User> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new EmailAlreadyInUseError(input.email);
    }
    const passwordHash = await this.hasher.hash(input.password);
    const user = User.create({
      email: input.email,
      name: input.name,
      password: passwordHash,
      role: input.role,
    });
    await this.users.save(user);
    return user;
  }
}
