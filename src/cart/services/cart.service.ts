import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CartItem, Cart, CartStatuses } from "../../cart/entities";
import { Repository } from "typeorm";

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) private cartRepo: Repository<Cart>,
    @InjectRepository(CartItem) private cartItemRepo: Repository<CartItem>,
  ) {}

  async findByUserId(userId: string): Promise<Cart | null> {
    return this.cartRepo.findOne({
      where: { user_id: userId },
      relations: { items: true },
    });
  }

  async createByUserId(user_id: string): Promise<Cart> {
    const cart = this.cartRepo.create({ user_id, status: CartStatuses.OPEN });
    return this.cartRepo.save(cart);
  }

  async findOrCreateByUserId(userId: string): Promise<Cart> {
    let cart = await this.findByUserId(userId);
    if (!cart) {
      cart = await this.createByUserId(userId);
    }
    return cart!;
  }

  async updateByUserId(
    userId: string,
    payload: { product_id: string; count: number },
  ): Promise<Cart> {
    const cart = await this.findOrCreateByUserId(userId);
    let item = await this.cartItemRepo.findOne({
      where: { cart: { id: cart.id }, product_id: payload.product_id },
    });

    if (!item && payload.count > 0) {
      item = this.cartItemRepo.create({
        cart,
        product_id: payload.product_id,
        count: payload.count,
      });
      await this.cartItemRepo.save(item);
    } else if (item && payload.count === 0) {
      await this.cartItemRepo.delete(item.id);
    } else if (item) {
      item.count = payload.count;
      await this.cartItemRepo.save(item);
    }

    const updatedCart = await this.findByUserId(userId);
    return updatedCart!;
  }

  async removeByUserId(userId: string): Promise<void> {
    const cart = await this.findByUserId(userId);
    if (cart) {
      await this.cartRepo.delete(cart.id);
    }
  }
}
