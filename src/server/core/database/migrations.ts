import mongoose, { Schema, Document } from 'mongoose';
import { UserModel } from '../../modules/users/user.model.ts';
import { OtpCodeModel } from '../../modules/auth/otp.model.ts';
import { RefreshTokenModel } from '../../modules/auth/refreshToken.model.ts';
import { BarberModel, WorkingDayEntry } from '../../modules/barbers/barber.model.ts';
import { ServiceModel } from '../../modules/services/service.model.ts';
import { ProductModel } from '../../modules/products/product.model.ts';
import { AppointmentModel } from '../../modules/appointments/appointment.model.ts';
import { QueueSessionModel } from '../../modules/queue/queueSession.model.ts';
import { NotificationModel } from '../../modules/notifications/notification.model.ts';
import { AuditLogModel } from '../../modules/admin/auditLog.model.ts';
import { BarberGroupModel } from '../../modules/admin/barberGroup.model.ts';
import { OutboxEventModel } from '../../infrastructure/outbox/outboxEvent.model.ts';
import { hashPassword } from '../utils/crypto.ts';
import { formatDateKey } from '../utils/dateKey.ts';

interface MigrationDoc extends Document {
  version: string;
  description: string;
  appliedAt: Date;
}

const migrationSchema = new Schema<MigrationDoc>(
  {
    version: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    appliedAt: { type: Date, default: Date.now },
  },
  { strict: true }
);

const MigrationModel =
  (mongoose.models.Migration as mongoose.Model<MigrationDoc>) ||
  mongoose.model<MigrationDoc>('Migration', migrationSchema);

const DEFAULT_WORKING_DAYS: WorkingDayEntry[] = [
  { dayKey: 'MON', name: 'Monday', enabled: true, startTime: '09:00', endTime: '18:00' },
  { dayKey: 'TUE', name: 'Tuesday', enabled: true, startTime: '09:00', endTime: '18:00' },
  { dayKey: 'WED', name: 'Wednesday', enabled: true, startTime: '09:00', endTime: '19:00' },
  { dayKey: 'THU', name: 'Thursday', enabled: true, startTime: '09:00', endTime: '19:00' },
  { dayKey: 'FRI', name: 'Friday', enabled: true, startTime: '09:00', endTime: '20:00' },
  { dayKey: 'SAT', name: 'Saturday', enabled: true, startTime: '09:00', endTime: '20:00' },
  { dayKey: 'SUN', name: 'Sunday', enabled: false, startTime: '10:00', endTime: '16:00' },
];

export async function syncAllDatabaseIndexes(): Promise<void> {
  await Promise.all([
    UserModel.syncIndexes(),
    OtpCodeModel.syncIndexes(),
    RefreshTokenModel.syncIndexes(),
    BarberModel.syncIndexes(),
    ServiceModel.syncIndexes(),
    ProductModel.syncIndexes(),
    AppointmentModel.syncIndexes(),
    QueueSessionModel.syncIndexes(),
    NotificationModel.syncIndexes(),
    AuditLogModel.syncIndexes(),
    BarberGroupModel.syncIndexes(),
    OutboxEventModel.syncIndexes(),
    MigrationModel.syncIndexes(),
  ]);
}

export async function runMigrationsAndSeed(): Promise<void> {
  await syncAllDatabaseIndexes();

  const existingV1 = await MigrationModel.findOne({ version: '2026_11_16_001_initial_daily_queue' });
  if (!existingV1) {

  // Ensure initial accounts exist idempotently
  const [clientHash, barberHash, adminHash] = await Promise.all([
    hashPassword('Barberly2026!'),
    hashPassword('Barber2026!'),
    hashPassword('Admin2026!'),
  ]);

  const assemUser = await UserModel.findOneAndUpdate(
    { email: 'atoutassem@gmail.com' },
    {
      $setOnInsert: {
        name: 'Assem',
        email: 'atoutassem@gmail.com',
        phone: '+1 (555) 382-9910',
        passwordHash: clientHash,
        role: 'client',
        avatarUrl:
          'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=240&h=240',
        isEmailVerified: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const tariqUser = await UserModel.findOneAndUpdate(
    { email: 'tariq.h@example.com' },
    {
      $setOnInsert: {
        name: 'Tariq H.',
        email: 'tariq.h@example.com',
        phone: '+1 (555) 890-4412',
        passwordHash: clientHash,
        role: 'client',
        isEmailVerified: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const marcusUser = await UserModel.findOneAndUpdate(
    { email: 'marcus.l@example.com' },
    {
      $setOnInsert: {
        name: 'Marcus L.',
        email: 'marcus.l@example.com',
        phone: '+1 (555) 671-2098',
        passwordHash: clientHash,
        role: 'client',
        isEmailVerified: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await UserModel.findOneAndUpdate(
    { email: 'admin@barberly.app' },
    {
      $setOnInsert: {
        name: 'Shop Admin',
        email: 'admin@barberly.app',
        phone: '+1 (555) 100-0001',
        passwordHash: adminHash,
        role: 'admin',
        isEmailVerified: true,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const barberSeeds = [
    {
      email: 'yassine@barberly.app',
      slug: 'yassine',
      name: 'Yassine',
      roleTitle: 'Senior Barber',
      chairNumber: 1,
      rating: 4.9,
      reviewsCount: 142,
      avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=260&h=260',
      specialties: ['Skin Fade', 'Beard Sculpting', 'Hot Towel Shave', 'Textured Crop'],
      experience: '8+ years',
      bio: 'Master of razor precision fades and beard alignment with high attention to facial structure and modern grooming standards.',
      maxClientsPerDay: 15,
      services: [
        {
          name: 'Skin Fade & Beard Sculpting',
          description: 'Precision skin fade blended with sharp razor beard line-up and hot towel finish.',
          durationMinutes: 45,
          price: 45,
          sortOrder: 1,
        },
        {
          name: 'Classic Haircut',
          description: 'Tailored scissor and clipper cut styled to suit your natural growth.',
          durationMinutes: 30,
          price: 30,
          sortOrder: 2,
        },
        {
          name: 'Hot Towel Shave & Styling',
          description: 'Traditional straight-razor shave with eucalyptus steam towels and styling.',
          durationMinutes: 35,
          price: 35,
          sortOrder: 3,
        },
      ],
    },
    {
      email: 'omar@barberly.app',
      slug: 'omar',
      name: 'Omar',
      roleTitle: 'Barber',
      chairNumber: 2,
      rating: 4.7,
      reviewsCount: 98,
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=260&h=260',
      specialties: ['Classic Gentleman Cut', 'Scissor Over Comb', 'Hair Treatment'],
      experience: '5 years',
      bio: 'Specialist in timeless tapered haircuts, low-maintenance business styles, and tailored head massages.',
      maxClientsPerDay: 12,
      services: [
        {
          name: 'Classic Gentleman Cut',
          description: 'Full scissor-over-comb cut with relaxing wash and blow-dry finish.',
          durationMinutes: 35,
          price: 32,
          sortOrder: 1,
        },
        {
          name: 'Beard Trim & Conditioning',
          description: 'Beard shaping with precision trimmers and nourishing argan oil.',
          durationMinutes: 20,
          price: 20,
          sortOrder: 2,
        },
      ],
    },
    {
      email: 'rami@barberly.app',
      slug: 'rami',
      name: 'Rami',
      roleTitle: 'Barber',
      chairNumber: 3,
      rating: 4.6,
      reviewsCount: 84,
      avatar:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=260&h=260',
      specialties: ['Taper Fade', 'Modern Quiff', 'Beard Design', 'Hair Highlights'],
      experience: '4 years',
      bio: 'Passionate about creative trends, crisp edge-ups, and contemporary street styles for all hair textures.',
      maxClientsPerDay: 12,
      services: [
        {
          name: 'Taper Fade & Line-Up',
          description: 'Crisp temple and neck taper with razor edge-up.',
          durationMinutes: 35,
          price: 34,
          sortOrder: 1,
        },
        {
          name: 'Full Grooming Package',
          description: 'Fade, beard design, wash, and matte clay styling.',
          durationMinutes: 50,
          price: 50,
          sortOrder: 2,
        },
      ],
    },
  ];

  let yassineBarberId: mongoose.Types.ObjectId | null = null;
  let yassineFirstService: {
    _id: mongoose.Types.ObjectId;
    name: string;
    description: string;
    durationMinutes: number;
    price: number;
  } | null = null;

  for (const seed of barberSeeds) {
    const barberUser = await UserModel.findOneAndUpdate(
      { email: seed.email },
      {
        $setOnInsert: {
          name: seed.name,
          email: seed.email,
          phone: '+1 (555) 200-000' + seed.chairNumber,
          passwordHash: barberHash,
          role: 'barber',
          avatarUrl: seed.avatar,
          isEmailVerified: true,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    const barberDoc = await BarberModel.findOneAndUpdate(
      { slug: seed.slug },
      {
        $setOnInsert: {
          userId: barberUser._id,
          slug: seed.slug,
          name: seed.name,
          roleTitle: seed.roleTitle,
          chairNumber: seed.chairNumber,
          rating: seed.rating,
          reviewsCount: seed.reviewsCount,
          avatar: seed.avatar,
          specialties: seed.specialties,
          experience: seed.experience,
          bio: seed.bio,
          workingDays: DEFAULT_WORKING_DAYS,
          capacityConfig: {
            maxClientsPerDay: seed.maxClientsPerDay,
            autoCloseWhenFull: true,
            allowWalkIns: true,
            queuePolicy: 'hybrid',
            noShowGraceMinutes: 15,
          },
          dateOverrides: [],
          isActive: true,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    if (seed.slug === 'yassine') {
      yassineBarberId = barberDoc._id;
    }

    for (const svc of seed.services) {
      const svcDoc = await ServiceModel.findOneAndUpdate(
        { barberId: barberDoc._id, name: svc.name },
        {
          $setOnInsert: {
            barberId: barberDoc._id,
            name: svc.name,
            description: svc.description,
            durationMinutes: svc.durationMinutes,
            price: svc.price,
            isActive: true,
            sortOrder: svc.sortOrder,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
      if (seed.slug === 'yassine' && !yassineFirstService) {
        yassineFirstService = svcDoc;
      }
    }
  }

  // Seed today's initial live queue session for Yassine so client/barber UX is immediately populated
  const todayKey = formatDateKey(new Date());
  if (yassineBarberId && yassineFirstService) {
    const existingSession = await QueueSessionModel.findOne({
      barberId: yassineBarberId,
      dateKey: todayKey,
    });

    if (!existingSession) {
      const now = new Date();
      const apt1 = await AppointmentModel.create({
        barberId: yassineBarberId,
        clientId: tariqUser._id,
        dateKey: todayKey,
        queueNumber: 1,
        serviceId: yassineFirstService._id,
        serviceSnapshot: {
          serviceId: yassineFirstService._id,
          name: yassineFirstService.name,
          description: yassineFirstService.description,
          durationMinutes: yassineFirstService.durationMinutes,
          price: yassineFirstService.price,
        },
        bookingStatus: 'confirmed',
        checkInStatus: 'checked_in',
        queueStatus: 'in_service',
        checkedInAt: new Date(now.getTime() - 25 * 60 * 1000),
        startedAt: new Date(now.getTime() - 10 * 60 * 1000),
      });

      const apt2 = await AppointmentModel.create({
        barberId: yassineBarberId,
        clientId: marcusUser._id,
        dateKey: todayKey,
        queueNumber: 2,
        serviceId: yassineFirstService._id,
        serviceSnapshot: {
          serviceId: yassineFirstService._id,
          name: 'Hot Towel Shave & Styling',
          description: yassineFirstService.description,
          durationMinutes: 35,
          price: 35,
        },
        bookingStatus: 'confirmed',
        checkInStatus: 'checked_in',
        queueStatus: 'waiting',
        checkedInAt: new Date(now.getTime() - 8 * 60 * 1000),
      });

      const apt3 = await AppointmentModel.create({
        barberId: yassineBarberId,
        clientId: assemUser._id,
        dateKey: todayKey,
        queueNumber: 3,
        serviceId: yassineFirstService._id,
        serviceSnapshot: {
          serviceId: yassineFirstService._id,
          name: yassineFirstService.name,
          description: yassineFirstService.description,
          durationMinutes: yassineFirstService.durationMinutes,
          price: yassineFirstService.price,
        },
        bookingStatus: 'confirmed',
        checkInStatus: 'not_checked_in',
        queueStatus: 'waiting',
      });

      await QueueSessionModel.create({
        barberId: yassineBarberId,
        dateKey: todayKey,
        lastIssuedTicket: 3,
        activeBookingsCount: 3,
        currentServing: 1,
        status: 'open',
        version: 1,
        entries: [
          {
            appointmentId: apt1._id,
            clientId: tariqUser._id,
            clientName: tariqUser.name,
            serviceName: apt1.serviceSnapshot.name,
            durationMinutes: apt1.serviceSnapshot.durationMinutes,
            queueNumber: 1,
            status: 'in_service',
            checkInStatus: 'checked_in',
            checkedInAt: apt1.checkedInAt,
            startedAt: apt1.startedAt,
            bookingCreatedAt: apt1.createdAt,
          },
          {
            appointmentId: apt2._id,
            clientId: marcusUser._id,
            clientName: marcusUser.name,
            serviceName: apt2.serviceSnapshot.name,
            durationMinutes: apt2.serviceSnapshot.durationMinutes,
            queueNumber: 2,
            status: 'waiting',
            checkInStatus: 'checked_in',
            checkedInAt: apt2.checkedInAt,
            bookingCreatedAt: apt2.createdAt,
          },
          {
            appointmentId: apt3._id,
            clientId: assemUser._id,
            clientName: assemUser.name,
            serviceName: apt3.serviceSnapshot.name,
            durationMinutes: apt3.serviceSnapshot.durationMinutes,
            queueNumber: 3,
            status: 'waiting',
            checkInStatus: 'not_checked_in',
            bookingCreatedAt: apt3.createdAt,
          },
        ],
      });
    }
  }

  // Seed an initial Barber Shop containing the initial barbers
  const allSeededBarbers = await BarberModel.find({}).select('_id slug').lean();
  if (allSeededBarbers.length > 0) {
    const algerIds = allSeededBarbers
      .filter((b) => b.slug === 'yassine' || b.slug === 'omar')
      .map((b) => b._id);
    await BarberGroupModel.findOneAndUpdate(
      { name: 'Main Studio' },
      {
        $setOnInsert: {
          name: 'Main Studio',
          description: 'Primary barbershop studio in central Algiers',
          wilayaCode: '16',
          wilayaName: 'Alger',
          baladia: 'Alger Centre',
          barberIds: algerIds.length > 0 ? algerIds : allSeededBarbers.map((b) => b._id),
          isActive: true,
        },
      },
      { upsert: true }
    );
  }

    await MigrationModel.create({
      version: '2026_11_16_001_initial_daily_queue',
      description: 'Initial indexes and seed data for daily booking and hybrid live queue',
    });
  }

  // v2 migration: Barber Shop locations, haircut details, and barber-scoped supplement products
  const existingV2 = await MigrationModel.findOne({ version: '2026_11_21_002_shops_haircuts_products' });
  if (!existingV2) {
    await BarberGroupModel.updateMany(
      { $or: [{ wilayaCode: { $exists: false } }, { wilayaCode: '' }] },
      { $set: { wilayaCode: '16', wilayaName: 'Alger', baladia: 'Alger Centre' } }
    );

    const [yassine, omar, rami] = await Promise.all([
      BarberModel.findOne({ slug: 'yassine' }).lean(),
      BarberModel.findOne({ slug: 'omar' }).lean(),
      BarberModel.findOne({ slug: 'rami' }).lean(),
    ]);

    if (rami) {
      await BarberGroupModel.findOneAndUpdate(
        { name: 'Oran Barber Lounge' },
        {
          $setOnInsert: {
            name: 'Oran Barber Lounge',
            description: 'Modern grooming & taper studio in Bir El Djir, Oran',
            wilayaCode: '31',
            wilayaName: 'Oran',
            baladia: 'Bir El Djir',
            barberIds: [rami._id],
            isActive: true,
          },
        },
        { upsert: true }
      );
    }

    // Backfill haircut details on seeded services if blank
    await ServiceModel.updateMany(
      { $or: [{ details: { $exists: false } }, { details: '' }] },
      {
        $set: {
          details:
            'Includes consultation, precision clipper & scissor work, neck razor clean-up, and styling finish.',
        },
      }
    );

    // Seed starter barber-scoped supplement products (strictly tied to barberId)
    const productSeeds: Array<{
      barberId: mongoose.Types.ObjectId;
      items: Array<{ name: string; description: string; price: number; sortOrder: number }>;
    }> = [];

    if (yassine) {
      productSeeds.push({
        barberId: yassine._id,
        items: [
          {
            name: 'Matte Styling Clay (100g)',
            description: 'Strong matte hold without shine, ideal for textured crops and fades.',
            price: 12,
            sortOrder: 1,
          },
          {
            name: 'Argan & Cedar Beard Elixir',
            description: 'Cold-pressed Moroccan argan oil to soften coarse beard hair and hydrate skin.',
            price: 15,
            sortOrder: 2,
          },
        ],
      });
    }

    if (omar) {
      productSeeds.push({
        barberId: omar._id,
        items: [
          {
            name: 'Classic Pomade Water-Soluble',
            description: 'Clean medium-shine control for timeless side parts and scissor cuts.',
            price: 14,
            sortOrder: 1,
          },
          {
            name: 'Soothing Post-Shave Balm',
            description: 'Alcohol-free chamomile lotion for razor-smooth comfort.',
            price: 11,
            sortOrder: 2,
          },
        ],
      });
    }

    if (rami) {
      productSeeds.push({
        barberId: rami._id,
        items: [
          {
            name: 'Sea Salt Volume Spray',
            description: 'Lightweight texture mist for natural volume and pre-blowout lift.',
            price: 10,
            sortOrder: 1,
          },
        ],
      });
    }

    for (const group of productSeeds) {
      for (const item of group.items) {
        await ProductModel.findOneAndUpdate(
          { barberId: group.barberId, name: item.name },
          {
            $setOnInsert: {
              barberId: group.barberId,
              name: item.name,
              description: item.description,
              price: item.price,
              imageUrl: '',
              isActive: true,
              sortOrder: item.sortOrder,
            },
          },
          { upsert: true }
        );
      }
    }

    await MigrationModel.create({
      version: '2026_11_21_002_shops_haircuts_products',
      description: 'Barber shop wilaya/baladia locations, haircut details, and barber-scoped product supplements',
    });
  }

  // v3 migration: Haircut ratings + Protein/Keratin treatment products linked per haircut
  const existingV3 = await MigrationModel.findOne({
    version: '2026_11_22_003_haircut_ratings_and_products',
  });
  if (!existingV3) {
    const [yassine, omar, rami] = await Promise.all([
      BarberModel.findOne({ slug: 'yassine' }).lean(),
      BarberModel.findOne({ slug: 'omar' }).lean(),
      BarberModel.findOne({ slug: 'rami' }).lean(),
    ]);

    const extraTreatmentSeeds: Array<{
      barberId: mongoose.Types.ObjectId;
      items: Array<{ name: string; description: string; price: number; sortOrder: number }>;
    }> = [];

    if (yassine) {
      extraTreatmentSeeds.push({
        barberId: yassine._id,
        items: [
          {
            name: 'Protein Hair Repair Treatment',
            description: 'Deep keratin-protein infusion to strengthen texture & add natural silkiness.',
            price: 18,
            sortOrder: 3,
          },
          {
            name: 'Keratin Smoothing Serum',
            description: 'Anti-frizz keratin coat for sleek finish and humidity protection.',
            price: 25,
            sortOrder: 4,
          },
        ],
      });
    }

    if (omar) {
      extraTreatmentSeeds.push({
        barberId: omar._id,
        items: [
          {
            name: 'Protein Scalp & Hair Boost',
            description: 'Restorative protein mask for thicker-feeling, healthy scissor cuts.',
            price: 16,
            sortOrder: 3,
          },
          {
            name: 'Keratin Softening Complex',
            description: 'Smooths unruly waves with vitamin-rich keratin finish.',
            price: 22,
            sortOrder: 4,
          },
        ],
      });
    }

    if (rami) {
      extraTreatmentSeeds.push({
        barberId: rami._id,
        items: [
          {
            name: 'Keratin Straight & Shine Care',
            description: 'Pro-grade keratin treatment paired with blow-dry styling.',
            price: 24,
            sortOrder: 2,
          },
          {
            name: 'Protein Curl Defining Cream',
            description: 'Lightweight protein complex for defined waves without stiffness.',
            price: 15,
            sortOrder: 3,
          },
        ],
      });
    }

    for (const group of extraTreatmentSeeds) {
      for (const item of group.items) {
        await ProductModel.findOneAndUpdate(
          { barberId: group.barberId, name: item.name },
          {
            $setOnInsert: {
              barberId: group.barberId,
              name: item.name,
              description: item.description,
              price: item.price,
              imageUrl: '',
              isActive: true,
              sortOrder: item.sortOrder,
            },
          },
          { upsert: true }
        );
      }
    }

    // Link barber-specific products & realistic ratings onto seeded haircuts
    const ratingPresets: Record<string, { rating: number; reviewsCount: number }> = {
      'Skin Fade & Beard Sculpting': { rating: 4.9, reviewsCount: 118 },
      'Classic Haircut': { rating: 4.8, reviewsCount: 84 },
      'Hot Towel Shave & Styling': { rating: 4.9, reviewsCount: 67 },
      'Classic Gentleman Cut': { rating: 4.8, reviewsCount: 73 },
      'Beard Trim & Conditioning': { rating: 4.7, reviewsCount: 41 },
      'Taper Fade & Line-Up': { rating: 4.8, reviewsCount: 59 },
      'Full Grooming Package': { rating: 4.9, reviewsCount: 52 },
    };

    for (const barberDoc of [yassine, omar, rami]) {
      if (!barberDoc) continue;
      const [barberServices, barberProducts] = await Promise.all([
        ServiceModel.find({ barberId: barberDoc._id }),
        ProductModel.find({ barberId: barberDoc._id }).sort({ sortOrder: 1 }).lean(),
      ]);
      const allProdIds = barberProducts.map((p) => p._id);

      for (let i = 0; i < barberServices.length; i++) {
        const svc = barberServices[i];
        const preset = ratingPresets[svc.name] || { rating: 4.8, reviewsCount: 32 };
        let configuredIds = allProdIds;
        if (allProdIds.length >= 3) {
          // Tailor different product sets per haircut so switching haircuts shows barber-configured items
          if (i === 0) configuredIds = allProdIds.slice(0, 3);
          else if (i === 1) configuredIds = allProdIds.filter((_, idx) => idx === 0 || idx >= 2);
          else configuredIds = allProdIds.slice(1);
        }

        await ServiceModel.updateOne(
          { _id: svc._id },
          {
            $set: {
              rating: preset.rating,
              reviewsCount: preset.reviewsCount,
              ...(svc.productIds && svc.productIds.length > 0
                ? {}
                : { productIds: configuredIds }),
            },
          }
        );
      }
    }

    await MigrationModel.create({
      version: '2026_11_22_003_haircut_ratings_and_products',
      description: 'Haircut ratings, Protein/Keratin treatment products, and per-haircut product links',
    });
  }
}
