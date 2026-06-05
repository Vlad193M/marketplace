import type { IUserRepository } from '../../../src/application/ports/IUserRepository.js';
import { User } from '../../../src/domain/entities/User.js';

/** In-memory IUserRepository for unit tests. */
export class InMemoryUserRepository implements IUserRepository {
  private readonly users = new Map<string, User>();

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return null;
  }

  async save(user: User): Promise<void> {
    this.users.set(user.id, user);
  }

  /** Test helper: preloads a user. */
  seed(user: User): User {
    this.users.set(user.id, user);
    return user;
  }
}
