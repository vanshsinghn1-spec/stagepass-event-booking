import { Request, Response } from 'express';
import { AuthService } from '../../services/AuthService';
import { loginSchema, registerSchema } from '../validators/authValidators';

/** HTTP adapter for authentication endpoints. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const payload = registerSchema.parse(req.body);
    const result = await this.authService.register(payload);
    res.status(201).json(result);
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const payload = loginSchema.parse(req.body);
    const result = await this.authService.login(payload);
    res.status(200).json(result);
  };
}
