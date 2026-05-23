import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
} from "typeorm";

export enum CartStatuses {
  OPEN = "OPEN",
  ORDERED = "ORDERED",
}

@Entity("carts")
export class Cart {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column("varchar")
  user_id: string;

  @Column({ type: "enum", enum: CartStatuses })
  status: CartStatuses;

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  created_at: Date;

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  updated_at: Date;

  @OneToMany(() => CartItem, (item) => item.cart)
  items: CartItem[];
}

@Entity("cart_items")
export class CartItem {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column("varchar")
  product_id: string;

  @Column("int")
  count: number;

  @ManyToOne(() => Cart, (cart) => cart.items)
  cart: Cart;
}
