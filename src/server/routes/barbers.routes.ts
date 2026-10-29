import { Router, Request, Response } from 'express';

export const barbersRouter = Router();

// In-memory / DB scaffold
const BARBERS = [
  {
    id: 'b1',
    name: 'Yassine',
    role: 'Senior Barber',
    rating: 4.9,
    reviewsCount: 128,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    specialties: ['Skin Fade', 'Beard Sculpting', 'Hot Towel Shave'],
    experience: '8 years',
  },
  {
    id: 'b2',
    name: 'Omar',
    role: 'Barber',
    rating: 4.7,
    reviewsCount: 95,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    specialties: ['Classic Cut', 'Scissor Work', 'Beard Trim'],
    experience: '4 years',
  },
  {
    id: 'b3',
    name: 'Rami',
    role: 'Barber',
    rating: 4.6,
    reviewsCount: 82,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    specialties: ['Modern Styling', 'Buzz Fade', 'Line-up'],
    experience: '3 years',
  },
];

barbersRouter.get('/', (req: Request, res: Response) => {
  res.json({ success: true, data: BARBERS });
});

barbersRouter.get('/:id', (req: Request, res: Response) => {
  const barber = BARBERS.find((b) => b.id === req.params.id);
  if (!barber) {
    return res.status(404).json({ success: false, error: 'Barber not found' });
  }
  return res.json({ success: true, data: barber });
});
