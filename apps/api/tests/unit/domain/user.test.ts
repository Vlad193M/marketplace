import { describe, it, expect } from 'vitest';
import { User } from '../../../src/domain/entities/User.js';

describe('User entity', () => {
  it('defaults to the BUYER role', () => {
    const user = User.create({ email: 'a@test.dev', name: 'A', password: 'hashed' });
    expect(user.role).toBe('BUYER');
    expect(user.isBuyer()).toBe(true);
    expect(user.isSeller()).toBe(false);
    expect(user.isAdmin()).toBe(false);
  });

  it('reports the SELLER role correctly', () => {
    const user = User.create({
      email: 's@test.dev',
      name: 'S',
      password: 'hashed',
      role: 'SELLER',
    });
    expect(user.isSeller()).toBe(true);
    expect(user.isBuyer()).toBe(false);
  });

  it('reports the ADMIN role correctly', () => {
    const user = User.create({ email: 'x@test.dev', name: 'X', password: 'hashed', role: 'ADMIN' });
    expect(user.isAdmin()).toBe(true);
  });
});
