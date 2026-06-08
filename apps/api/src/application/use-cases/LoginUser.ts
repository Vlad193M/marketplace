import type { LoginInput } from '@marketplace/shared';
import { User } from '../../domain/entities/User.js';
import { InvalidCredentialsError } from '../../domain/errors/index.js';
import type { IUserRepository } from '../ports/IUserRepository.js';
import type { IPasswordHasher } from '../ports/IPasswordHasher.js';

/** Authenticates a user by email + password. Returns the user on success; the
 * interface layer is responsible for issuing a token from it. A single generic
 * error is thrown for both "no such user" and "wrong password" so the endpoint
 * never reveals which emails are registered. */
export class LoginUserUseCase {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  async execute(input: LoginInput): Promise<User> {
    const user = await this.users.findByEmail(input.email);
    if (!user) {
      throw new InvalidCredentialsError();
    }
    const matches = await this.hasher.compare(input.password, user.password);
    if (!matches) {
      throw new InvalidCredentialsError();
    }
    return user;
  }
}
