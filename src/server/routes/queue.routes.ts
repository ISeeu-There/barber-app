import { Router, Request, Response } from 'express';

export const queueRouter = Router();

let QUEUE_STATE = [
  { id: 1, number: '#1', status: 'Finished', time: '09:45', isCurrentClient: false },
  { id: 2, number: '#2', status: 'In service', time: '09:52', isCurrentClient: false },
  { id: 3, number: '#3', status: 'Your turn is coming', time: '10:00', isCurrentClient: true },
  { id: 4, number: '#4', status: 'Waiting', time: '-', isCurrentClient: false },
  { id: 5, number: '#5', status: 'Waiting', time: '-', isCurrentClient: false },
];

queueRouter.get('/status', (req: Request, res: Response) => {
  res.json({
    success: true,
    estimatedWaitMinutes: 10,
    currentQueuePosition: 3,
    items: QUEUE_STATE,
  });
});

queueRouter.post('/advance', (req: Request, res: Response) => {
  // Barber admin advances queue
  res.json({ success: true, message: 'Queue updated', items: QUEUE_STATE });
});
