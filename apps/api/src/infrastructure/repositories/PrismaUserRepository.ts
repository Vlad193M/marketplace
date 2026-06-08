import type { IUserRepository } from '../../application/ports/IUserRepository.js';
import { User } from '../../domain/entities/User.js';
import type { Role } from '../../domain/entities/User.js';
import type { PrismaClientLike } from '../prisma.js';

interface UserRow {
  id: string;
  email: string;
  name: string;
  password: string;
  role: Role;
}

function toDomain(row: UserRow): User {
  return User.fromPersistence({
    id: row.id,
    email: row.email,
    name: row.name,
    password: row.password,
    role: row.role,
  });
}

/** Prisma-backed IUserRepository. */
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email } });
    return row ? toDomain(row) : null;
  }

  async save(user: User): Promise<void> {
    const data = {
      email: user.email,
      name: user.name,
      password: user.password,
      role: user.role,
    };
    // Upsert by the domain-assigned id so `save` covers both create and update.
    await this.db.user.upsert({
      where: { id: user.id },
      create: { id: user.id, ...data },
      update: data,
    });
  }
}
