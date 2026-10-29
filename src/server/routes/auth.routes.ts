import { Router, Request, Response } from 'express';

export const authRouter = Router();

/**
 * Authentication Endpoints (Scaffolded for future DB & session integration)
 */
authRouter.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  // TODO: Validate user credentials with database
  return res.json({
    success: true,
    user: {
      id: 'usr_assem_101',
      name: 'Assem',
      email: email || 'atoutassem@gmail.com',
      avatar: '/assets/aistudio/image_73a8195e.png',
    },
    token: 'jwt_mock_token_12345',
  });
});

authRouter.post('/register', async (req: Request, res: Response) => {
  const { name, email, password } = req.body;
  // TODO: Create user record in database
  return res.status(201).json({
    success: true,
    user: { id: `usr_${Date.now()}`, name, email },
  });
});

authRouter.get('/me', (req: Request, res: Response) => {
  // TODO: Verify JWT token from headers
  return res.json({
    user: {
      id: 'usr_assem_101',
      name: 'Assem',
      email: 'atoutassem@gmail.com',
    },
  });
});

authRouter.post('/logout', (req: Request, res: Response) => {
  return res.json({ success: true, message: 'Logged out successfully' });
});
