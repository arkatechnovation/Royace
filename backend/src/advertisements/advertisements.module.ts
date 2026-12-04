import { BadRequestException, Body, Controller, Get, Header, Module, Param, Post, Put, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectModel, MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsBoolean, IsISO8601, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Model } from 'mongoose';
import { randomUUID } from 'crypto';
import { join } from 'path';
import * as sharp from 'sharp';
import { AdminGuard, JwtAuthGuard } from '../auth/guards/auth.guard';

@Schema({ timestamps: true })
class Advertisement {
  @Prop({ type: String }) _id: string;
  @Prop() enabled: boolean;
  @Prop() title: string;
  @Prop() message: string;
  @Prop() image: string;
  @Prop() mobileImage?: string;
  @Prop() link: string;
  @Prop({ type: Date }) startsAt: Date;
  @Prop({ type: Date }) endsAt: Date;
}
const advertisementSchema = SchemaFactory.createForClass(Advertisement);

// Accept storefront paths and HTTP(S) URLs, including an empty optional field.
const webPath = /^(?:$|\/(?!\/)[^\\\s]*|https?:\/\/[^\\\s]+)$/i;
class AdvertisementDto {
  @IsBoolean() enabled: boolean;
  @IsString() @MaxLength(160) title: string;
  @IsString() @MaxLength(600) message: string;
  @IsString() @Matches(webPath) image: string;
  @IsOptional() @IsString() @Matches(webPath) mobileImage?: string;
  @IsString() @Matches(webPath) link: string;
  @IsOptional() @IsISO8601() startsAt?: string;
  @IsOptional() @IsISO8601() endsAt?: string;
}

@Controller('advertisements')
class AdvertisementsController {
  constructor(@InjectModel(Advertisement.name) private ads: Model<Advertisement>) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async current() {
    const now = Date.now();
    const enabled = await this.ads.find({ enabled: true }).lean();
    const active = enabled.filter(ad => (!ad.startsAt || +ad.startsAt <= now) && (!ad.endsAt || +ad.endsAt > now));
    const boundaries = enabled.flatMap(ad => [Number(ad.startsAt), Number(ad.endsAt)]).filter(time => time > now);
    return { active, now, nextChange: boundaries.length ? Math.min(...boundaries) : null };
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, AdminGuard)
  list() { return this.ads.find().lean(); }

  @Post('admin/image')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 8 * 1024 * 1024 } }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choose an image');
    const filename = 'advertisement-' + randomUUID() + '.webp';
    try {
      await sharp(file.buffer, { limitInputPixels: 40000000 }).rotate()
        .resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 85 })
        .toFile(join(__dirname, '../../uploads', filename));
    } catch {
      throw new BadRequestException('Unable to process this image');
    }
    return { image: '/uploads/' + filename };
  }

  @Put('admin/:placement')
  @UseGuards(JwtAuthGuard, AdminGuard)
  save(@Param('placement') placement: string, @Body() dto: AdvertisementDto) {
    if (!['banner', 'popup'].includes(placement)) throw new BadRequestException('Unknown placement');
    if (dto.enabled && !dto.title.trim() && !dto.image && !dto.mobileImage) throw new BadRequestException('Add a title or an image');
    if (dto.startsAt && dto.endsAt && Date.parse(dto.endsAt) <= Date.parse(dto.startsAt)) {
      throw new BadRequestException('End time must follow start time');
    }
    return this.ads.findByIdAndUpdate(placement, { $set: { ...dto, title: dto.title.trim(),
      startsAt: dto.startsAt || null, endsAt: dto.endsAt || null } }, { upsert: true, new: true });
  }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: Advertisement.name, schema: advertisementSchema }])],
  controllers: [AdvertisementsController],
})
export class AdvertisementsModule {}
