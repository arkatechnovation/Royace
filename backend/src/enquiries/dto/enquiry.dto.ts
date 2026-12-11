import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { EnquiryStatus } from '../schemas/enquiry.schema';

export class CreateEnquiryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsEmail()
  @MaxLength(180)
  email: string;

  @IsString()
  @MinLength(7)
  @MaxLength(30)
  phone: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  subject: string;

  @ValidateIf((dto) => dto.source !== 'homepage-enquiry' || dto.message !== undefined)
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message?: string;

  @ValidateIf((dto) => (dto.source === 'homepage-enquiry' && dto.message === undefined) || dto.city !== undefined)
  @IsString()
  @Matches(/\S/, { message: 'City is required' })
  @MaxLength(120)
  city?: string;

  @ValidateIf((dto) => (dto.source === 'homepage-enquiry' && dto.message === undefined) || dto.pinCode !== undefined)
  @IsString()
  @Matches(/^[1-9][0-9]{5}$/)
  pinCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  product?: string;
}

export class UpdateEnquiryStatusDto {
  @IsIn(Object.values(EnquiryStatus))
  status: EnquiryStatus;
}
