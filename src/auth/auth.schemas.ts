import { z } from 'zod';

export const signInSchema = z.strictObject({
  email: z.email(),
  password: z.string().min(1),
});

export type SignInDto = z.infer<typeof signInSchema>;

export const accessTokenSchema = z
  .strictObject({
    accessToken: z.string(),
    expiresIn: z.int().meta({ description: 'Segundos até o token vencer' }),
  })
  .meta({ id: 'AccessToken' });

export const userSchema = z
  .strictObject({
    id: z.uuid(),
    email: z.email(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'User' });
