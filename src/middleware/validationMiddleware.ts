import { Request, Response, NextFunction } from "express";
import Joi from "joi";

export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join("."),
        message: detail.message,
      }));

      res.status(400).json({
        error: "Validation failed",
        details: errors,
      });
      return;
    }

    req.body = value;
    next();
  };
};

// Common validation schemas
export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

export const reportSchema = Joi.object({
  member_id: Joi.string().pattern(/^\w+$/).required(),
  transaction_date: Joi.date().iso().required(),
  amount: Joi.number().positive().required(),
});

export const followUpSchema = Joi.object({
  member_id: Joi.string().required(),
  is_active: Joi.boolean().required(),
  responded: Joi.boolean().allow(null).optional(),
  has_complaint: Joi.boolean().allow(null).optional(),
  complaint_text: Joi.string().allow(null, "").optional(),
  follow_up_scheduled: Joi.date().iso().allow(null).optional(),
});
