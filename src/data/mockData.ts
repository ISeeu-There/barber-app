import { Barber, DayOption, TimeSlot, Appointment, QueueEntry, UserProfile } from '../types/index.ts';

export const INITIAL_USER: UserProfile = {
  name: 'Assem',
  email: 'atoutassem@gmail.com',
  phone: '+1 (555) 382-9910',
  avatarInitial: 'A',
  // Can use styled monogram or avatar
};

export const BARBERS: Barber[] = [
  {
    id: 'yassine',
    name: 'Yassine',
    role: 'Senior Barber',
    rating: 4.9,
    reviewsCount: 142,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260&h=260',
    specialties: ['Skin Fade', 'Beard Sculpting', 'Hot Towel Shave', 'Textured Crop'],
    experience: '8+ years',
    bio: 'Master of razor precision fades and beard alignment with high attention to facial structure and modern grooming standards.',
  },
  {
    id: 'omar',
    name: 'Omar',
    role: 'Barber',
    rating: 4.7,
    reviewsCount: 98,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=260&h=260',
    specialties: ['Classic Gentleman Cut', 'Scissor Over Comb', 'Hair Treatment'],
    experience: '5 years',
    bio: 'Specialist in timeless tapered haircuts, low-maintenance business styles, and tailored head massages.',
  },
  {
    id: 'rami',
    name: 'Rami',
    role: 'Barber',
    rating: 4.6,
    reviewsCount: 84,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=260&h=260',
    specialties: ['Taper Fade', 'Modern Quiff', 'Beard Design', 'Hair Highlights'],
    experience: '4 years',
    bio: 'Passionate about creative trends, crisp edge-ups, and contemporary street styles for all hair textures.',
  },
];

export const DAYS_LIST: DayOption[] = [
  { dayOfWeek: 'MON', dayNumber: 13, month: 'Oct', fullDate: 'Monday, 13 Oct 2025', isAvailable: true },
  { dayOfWeek: 'TUE', dayNumber: 14, month: 'Oct', fullDate: 'Tuesday, 14 Oct 2025', isAvailable: true },
  { dayOfWeek: 'WED', dayNumber: 15, month: 'Oct', fullDate: 'Wednesday, 15 Oct 2025', isAvailable: true },
  { dayOfWeek: 'THU', dayNumber: 16, month: 'Oct', fullDate: 'Thursday, 16 Oct 2025', isAvailable: true },
  { dayOfWeek: 'FRI', dayNumber: 17, month: 'Oct', fullDate: 'Friday, 17 Oct 2025', isAvailable: true },
  { dayOfWeek: 'SAT', dayNumber: 18, month: 'Oct', fullDate: 'Saturday, 18 Oct 2025', isAvailable: true },
  { dayOfWeek: 'SUN', dayNumber: 19, month: 'Oct', fullDate: 'Sunday, 19 Oct 2025', isAvailable: true },
];

export const TIME_SLOTS: TimeSlot[] = [
  { time: '09:00', available: true },
  { time: '10:00', available: true },
  { time: '11:00', available: true },
  { time: '12:00', available: true },
  { time: '14:00', available: true },
  { time: '15:00', available: true },
  { time: '16:00', available: true },
  { time: '17:00', available: true },
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt_101',
    barberId: 'yassine',
    barberName: 'Yassine',
    barberRole: 'Senior Barber',
    barberAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260&h=260',
    barberRating: 4.9,
    dateString: 'Wednesday, 15 Oct 2025',
    dayAbbr: 'WED',
    dayNumber: 15,
    monthAbbr: 'Oct',
    timeSlot: '10:00 AM',
    queuePosition: 3,
    status: 'upcoming',
  },
  {
    id: 'apt_past_1',
    barberId: 'yassine',
    barberName: 'Yassine',
    barberRole: 'Senior Barber',
    barberAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260&h=260',
    barberRating: 4.9,
    dateString: 'Wednesday, 01 Oct 2025',
    dayAbbr: 'WED',
    dayNumber: 1,
    monthAbbr: 'Oct',
    timeSlot: '11:00 AM',
    queuePosition: 2,
    status: 'past',
  },
];

export const INITIAL_QUEUE: QueueEntry[] = [
  { id: 1, number: '#1', status: 'Finished', time: '09:45', isUser: false, name: 'Karim S.' },
  { id: 2, number: '#2', status: 'In service', time: '09:52', isUser: false, name: 'David M.' },
  { id: 3, number: '#3', status: 'Your turn is coming', time: '10:00', isUser: true, name: 'Assem' },
  { id: 4, number: '#4', status: 'Waiting', time: '-', isUser: false, name: 'Tariq H.' },
  { id: 5, number: '#5', status: 'Waiting', time: '-', isUser: false, name: 'Marcus L.' },
];
