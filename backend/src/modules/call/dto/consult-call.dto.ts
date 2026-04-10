import * as Joi from 'joi';
import { Allow } from 'class-validator';
import { CONSULT_CALL_PROVIDER } from '../constants/consult-call.constant';

export class CreateConsultCallDto {
  @Allow()
  HO_TEN: string;

  @Allow()
  SO_DIEN_THOAI: string;

  @Allow()
  NOI_DUNG?: string | null;

  @Allow()
  KHACH_HANG_ID?: number | null;

  public static VALIDATE_SCHEMA = Joi.object({
    HO_TEN: Joi.string().trim().max(255).required(),
    SO_DIEN_THOAI: Joi.string().trim().max(20).required(),
    NOI_DUNG: Joi.string().allow(null, '').optional(),
    KHACH_HANG_ID: Joi.number().integer().positive().allow(null).optional(),
  });
}

export class AcceptConsultCallDto {
  @Allow()
  PROVIDER?: 'AGORA';

  @Allow()
  ADMIN_ID?: number;

  public static VALIDATE_SCHEMA = Joi.object({
    PROVIDER: Joi.string()
      .valid(...Object.values(CONSULT_CALL_PROVIDER))
      .optional(),
    ADMIN_ID: Joi.number().optional(),
  });
}

export class RejectConsultCallDto {
  @Allow()
  REASON?: string | null;

  @Allow()
  ADMIN_ID?: number;

  public static VALIDATE_SCHEMA = Joi.object({
    REASON: Joi.string().trim().max(255).allow(null, '').optional(),
    ADMIN_ID: Joi.number().optional(),
  });
}

export class CancelConsultCallDto {
  @Allow()
  REASON?: string | null;

  @Allow()
  ADMIN_ID?: number;

  public static VALIDATE_SCHEMA = Joi.object({
    REASON: Joi.string().trim().max(255).allow(null, '').optional(),
    ADMIN_ID: Joi.number().optional(),
  });
}

export class EndConsultCallDto {
  @Allow()
  REASON?: string | null;

  @Allow()
  ADMIN_ID?: number;

  public static VALIDATE_SCHEMA = Joi.object({
    REASON: Joi.string().trim().max(255).allow(null, '').optional(),
    ADMIN_ID: Joi.number().optional(),
  });
}
