import { describe, it, expect, beforeEach } from 'vitest';
import { RegisterUserUseCase } from '../../../src/application/use-cases/RegisterUser.js';
import { EmailAlreadyInUseError } from '../../../src/domain/errors/index.js';
import { InMemoryUserRepository, FakePasswordHasher, makeUser } from '../in-memory/index.js';

describe('RegisterUserUseCase', () => {
  let users: InMemoryUserRepository;
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    useCase = new RegisterUserUseCase(users, new FakePasswordHasher());
  });

  it('registers a new user, hashing the password and persisting it', async () => {
    const user = await useCase.execute({
      email: 'new@test.dev',
      name: 'New User',
      password: 'plaintext123',
      role: 'BUYER',
    });

    expect(user.email).toBe('new@test.dev');
    expect(user.role).toBe('BUYER');
    // Password is stored hashed, never as plaintext.
    expect(user.password).toBe('hashed:plaintext123');
    expect(await users.findByEmail('new@test.dev')).not.toBeNull();
  });

  it('can register a seller', async () => {
    const user = await useCase.execute({
      email: 'seller@test.dev',
      name: 'Seller',
      password: 'plaintext123',
      role: 'SELLER',
    });
    expect(user.isSeller()).toBe(true);
  });

  it('throws EmailAlreadyInUseError when the email is taken', async () => {
    users.seed(makeUser({ email: 'taken@test.dev' }));

    await expect(
      useCase.execute({
        email: 'taken@test.dev',
        name: 'Dup',
        password: 'plaintext123',
        role: 'BUYER',
      }),
    ).rejects.toThrow(EmailAlreadyInUseError);
  });
});
