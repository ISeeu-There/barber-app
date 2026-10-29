import { Router, Request, Response } from 'express';

export const appointmentsRouter = Router();

const APPOINTMENTS = [
  {
    id: 'apt_101',
    barberId: 'b1',
    barberName: 'Yassine',
    barberRole: 'Senior Barber',
    rating: 4.9,
    dateString: 'Wednesday, 15 Oct 2025',
    dayAbbr: 'WED',
    dayNumber: 15,
    monthAbbr: 'Oct',
    timeSlot: '10:00 AM',
    queuePosition: 3,
    status: 'upcoming',
  },
];

appointmentsRouter.get('/', (req: Request, res: Response) => {
  const status = req.query.status as string;
  const filtered = status
    ? APPOINTMENTS.filter((a) => a.status === status)
    : APPOINTMENTS;
  res.json({ success: true, data: filtered });
});

appointmentsRouter.post('/book', (req: Request, res: Response) => {
  const { barberId, barberName, dateString, timeSlot } = req.body;
  const newAppointment = {
    id: `apt_${Date.now()}`,
    barberId: barberId || 'b1',
    barberName: barberName || 'Yassine',
    barberRole: 'Senior Barber',
    rating: 4.9,
    dateString: dateString || 'Wednesday, 15 Oct 2025',
    dayAbbr: 'WED',
    dayNumber: 15,
    monthAbbr: 'Oct',
    timeSlot: timeSlot || '10:00 AM',
    queuePosition: 3,
    status: 'upcoming',
  };
  APPOINTMENTS.push(newAppointment);
  res.status(201).json({ success: true, data: newAppointment });
});
