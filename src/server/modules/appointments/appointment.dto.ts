import { AppointmentDocument, BookingStatus, CheckInStatus, QueueStatus, ServiceSnapshot } from './appointment.model.ts';
import { formatDisplayDateFromKey } from '../../core/utils/dateKey.ts';

export interface AppointmentBarberSummaryDTO {
  id: string;
  slug: string;
  name: string;
  role: string;
  chairNumber: number;
  avatar: string;
  rating: number;
}

export interface AppointmentClientSummaryDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface AppointmentDTO {
  id: string;
  barberId: string;
  clientId: string;
  dateKey: string;
  dateString: string;
  dayAbbr: string;
  dayNumber: number;
  monthAbbr: string;
  queueNumber: number;
  serviceId: string;
  serviceSnapshot: {
    serviceId: string;
    name: string;
    description: string;
    durationMinutes: number;
    price: number;
  };
  bookingStatus: BookingStatus;
  checkInStatus: CheckInStatus;
  queueStatus: QueueStatus;
  notifiedAt?: string;
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  skippedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
  barber?: AppointmentBarberSummaryDTO;
  client?: AppointmentClientSummaryDTO;
}

export function toAppointmentDTO(
  doc: AppointmentDocument,
  barber?: AppointmentBarberSummaryDTO,
  client?: AppointmentClientSummaryDTO
): AppointmentDTO {
  const displayDate = formatDisplayDateFromKey(doc.dateKey);
  const snap: ServiceSnapshot = doc.serviceSnapshot;

  return {
    id: doc._id.toString(),
    barberId: doc.barberId.toString(),
    clientId: doc.clientId.toString(),
    dateKey: doc.dateKey,
    dateString: displayDate.fullDate,
    dayAbbr: displayDate.dayAbbr,
    dayNumber: displayDate.dayNumber,
    monthAbbr: displayDate.monthAbbr,
    queueNumber: doc.queueNumber,
    serviceId: doc.serviceId.toString(),
    serviceSnapshot: {
      serviceId: snap.serviceId.toString(),
      name: snap.name,
      description: snap.description,
      durationMinutes: snap.durationMinutes,
      price: snap.price,
    },
    bookingStatus: doc.bookingStatus,
    checkInStatus: doc.checkInStatus,
    queueStatus: doc.queueStatus,
    notifiedAt: doc.notifiedAt?.toISOString(),
    checkedInAt: doc.checkedInAt?.toISOString(),
    startedAt: doc.startedAt?.toISOString(),
    completedAt: doc.completedAt?.toISOString(),
    skippedAt: doc.skippedAt?.toISOString(),
    cancelledAt: doc.cancelledAt?.toISOString(),
    cancelReason: doc.cancelReason,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    ...(barber ? { barber } : {}),
    ...(client ? { client } : {}),
  };
}
