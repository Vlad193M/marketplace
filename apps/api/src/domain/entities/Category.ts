export interface CategoryProps {
  id: string;
  name: string;
}

/** A product category. Minimal value object — used to validate that a product
 * references an existing category. */
export class Category {
  constructor(private readonly props: CategoryProps) {}

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }
}
