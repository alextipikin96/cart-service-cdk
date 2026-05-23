import {
  Controller,
  Get,
  Delete,
  Put,
  Body,
  Req,
  UseGuards,
  HttpStatus,
  HttpCode,
  BadRequestException,
} from "@nestjs/common";
import { Request } from "express";
import { BasicAuthGuard } from "../auth";
import { CartService } from "./services/cart.service";

class PutCartPayloadDto {
  product_id: string;
  count: number;
}

@Controller("api/profile/cart")
export class CartController {
  constructor(private cartService: CartService) {}

  @UseGuards(BasicAuthGuard)
  @Get()
  async findUserCart(@Req() req: Request) {
    const user = req.user as { id?: string };
    if (!user.id) {
      throw new BadRequestException("User id not found");
    }
    const cart = await this.cartService.findOrCreateByUserId(user.id);
    return cart.items;
  }

  @UseGuards(BasicAuthGuard)
  @Put()
  async updateUserCart(@Req() req: Request, @Body() body: PutCartPayloadDto) {
    const user = req.user as { id?: string };
    if (!user.id) {
      throw new BadRequestException("User id not found");
    }
    const cart = await this.cartService.updateByUserId(user.id, body);
    return cart.items;
  }

  @UseGuards(BasicAuthGuard)
  @Delete()
  @HttpCode(HttpStatus.OK)
  async clearUserCart(@Req() req: Request) {
    const user = req.user as { id?: string };
    if (!user.id) {
      throw new BadRequestException("User id not found");
    }
    await this.cartService.removeByUserId(user.id);
  }
}
