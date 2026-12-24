const { z } = require('zod');

const registerSchema = z.object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    password: z.string().min(12).max(128),
    role: z.enum(['freelancer', 'client']).default('freelancer')
});

const loginSchema = z.object({
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    password: z.string().min(1).max(128),
    mfaToken: z.string().regex(/^\d{6}$/).optional()
});

const forgotPasswordSchema = z.object({
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase())
});

const resetPasswordSchema = z.object({
    token: z.string().min(1).max(128),
    password: z.string().min(12).max(128)
});

module.exports = { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema };
