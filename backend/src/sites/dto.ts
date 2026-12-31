import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { WORK_TYPES } from '../ratings/types';

export class LocationDto {
  @IsString()
  @MinLength(1, { message: 'Choose a location from the suggestions.' })
  @MaxLength(160)
  label!: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsString()
  @MinLength(1, { message: 'The location needs a time zone.' })
  timezone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  admin1?: string;
}

export class CreateSiteDto {
  @IsString()
  @MinLength(1, { message: 'Enter a site name.' })
  @MaxLength(80, { message: 'Site names can be at most 80 characters.' })
  name!: string;

  @IsIn(WORK_TYPES, { message: 'Choose roofing, concrete, or crane work.' })
  workType!: (typeof WORK_TYPES)[number];

  @ValidateNested()
  @Type(() => LocationDto)
  location!: LocationDto;
}

export class UpdateSiteDto extends CreateSiteDto {}
