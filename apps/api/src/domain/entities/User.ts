import { generateId } from '../support/id.js';

export type Role = 'BUYER' | 'SELLER' | 'ADMIN';

export interface UserProps {
  id: string;
  email: string;
  name: string;
  /** Already-hashed password. The domain never sees or produces plaintext. */
  password: string;
  role: Role;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  /** Creates a brand-new user. `role` defaults to BUYER. */
  static create(input: {
    email: string;
    name: string;
    password: string;
    role?: Role;
    id?: string;
  }): User {
    return new User({
      id: input.id ?? generateId(),
      email: input.email,
      name: input.name,
      password: input.password,
      role: input.role ?? 'BUYER',
    });
  }

  /** Rehydrates a user from persisted data without re-running creation logic. */
  static fromPersistence(props: UserProps): User {
    return new User({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get name(): string {
    return this.props.name;
  }

  get password(): string {
    return this.props.password;
  }

  get role(): Role {
    return this.props.role;
  }

  isSeller(): boolean {
    return this.props.role === 'SELLER';
  }

  isBuyer(): boolean {
    return this.props.role === 'BUYER';
  }

  isAdmin(): boolean {
    return this.props.role === 'ADMIN';
  }
}
