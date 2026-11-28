export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Barberly Daily Booking & Live Queue API',
    version: '2.0.0',
    description:
      'Modular Monolith Express + MongoDB (Mongoose) API for Barberly daily capacity bookings, hybrid live virtual queue management, manual barber notifications, SSE real-time streams, and RBAC Back-Office controls.',
  },
  servers: [{ url: '/api', description: 'Barberly API Base' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'Health & MongoDB status check', tags: ['System'], responses: { '200': { description: 'OK' } } },
    },
    '/auth/register': {
      post: { summary: 'Step 1: Register account and issue 4-digit hashed OTP', tags: ['Auth'], responses: { '201': { description: 'OTP issued' } } },
    },
    '/auth/verify-otp': {
      post: { summary: 'Step 2: Verify email OTP and issue JWT + refresh token', tags: ['Auth'], responses: { '200': { description: 'Verified' } } },
    },
    '/auth/resend-otp': {
      post: { summary: 'Resend verification OTP', tags: ['Auth'], responses: { '200': { description: 'OTP reissued' } } },
    },
    '/auth/login': {
      post: { summary: 'Authenticate with email & Argon2id password', tags: ['Auth'], responses: { '200': { description: 'Authenticated' } } },
    },
    '/auth/refresh': {
      post: { summary: 'Rotate refresh token (with reuse detection)', tags: ['Auth'], responses: { '200': { description: 'Tokens rotated' } } },
    },
    '/auth/logout': {
      post: { summary: 'Revoke active refresh token family', tags: ['Auth'], responses: { '200': { description: 'Logged out' } } },
    },
    '/auth/me': {
      get: { summary: 'Get authenticated user profile', tags: ['Auth'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'User DTO' } } },
    },
    '/barbers': {
      get: { summary: 'List active barbers with services and products', tags: ['Barbers'], responses: { '200': { description: 'Barbers list' } } },
    },
    '/barbers/{barberId}/availability': {
      get: { summary: 'Get daily capacity availability (no time slots)', tags: ['Barbers'], responses: { '200': { description: 'Daily availability array' } } },
    },
    '/barbers/{barberId}/services': {
      get: { summary: 'List active haircuts/services for a barber', tags: ['Barbers'], responses: { '200': { description: 'Haircuts list' } } },
      post: { summary: 'Create a haircut with image & details (owning barber)', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Haircut created' } } },
    },
    '/barbers/{barberId}/services/{serviceId}': {
      patch: { summary: 'Update a haircut (owning barber)', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Haircut updated' } } },
      delete: { summary: 'Delete a haircut (owning barber)', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Haircut deleted' } } },
    },
    '/barbers/{barberId}/products': {
      get: { summary: 'List active supplement products scoped to barber:id', tags: ['Barbers'], responses: { '200': { description: 'Products list' } } },
      post: { summary: 'Create a barber-scoped supplement product (owning barber)', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Product created' } } },
    },
    '/barbers/{barberId}/products/{productId}': {
      patch: { summary: 'Update a supplement product (owning barber)', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Product updated' } } },
      delete: { summary: 'Delete a supplement product (owning barber)', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Product deleted' } } },
    },
    '/shops': {
      get: { summary: 'List barber shops filtered by Algeria 69 wilayas & baladia', tags: ['Shops'], responses: { '200': { description: 'Barber shops list' } } },
    },
    '/shops/{shopId}/availability': {
      get: { summary: 'Get aggregated daily availability across all barbers in selected barber shop', tags: ['Shops'], responses: { '200': { description: 'Shop availability array' } } },
    },
    '/barbers/{barberId}/appointments': {
      get: { summary: 'Paginated barber daily appointments list', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Appointments' } } },
    },
    '/barbers/{barberId}/queue': {
      get: { summary: 'Get barber daily live customer queue', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Daily queue DTO' } } },
    },
    '/barbers/{barberId}/queue/notify-next': {
      post: { summary: 'Notify next eligible waiting client', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Client notified' } } },
    },
    '/barbers/{barberId}/queue/reset': {
      post: { summary: 'Safeguarded daily queue reset', tags: ['Barber BO'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Queue reset' } } },
    },
    '/appointments': {
      post: { summary: 'Create confirmed daily booking with optional product supplements', tags: ['Appointments'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Confirmed booking created' }, '409': { description: 'Daily capacity full or closed' } } },
    },
    '/appointments/me': {
      get: { summary: 'List authenticated client appointments', tags: ['Appointments'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Client bookings' } } },
    },
    '/appointments/{id}': {
      get: { summary: 'Get booking details (owner/barber/admin)', tags: ['Appointments'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Appointment DTO' } } },
    },
    '/appointments/{id}/cancel': {
      post: { summary: 'Cancel booking and update daily queue capacity', tags: ['Appointments'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Booking cancelled' } } },
    },
    '/queue/{appointmentId}': {
      get: { summary: 'Client live queue position, people ahead, and notification status', tags: ['Queue'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Client live queue DTO' } } },
    },
    '/queue/{appointmentId}/check-in': {
      post: { summary: 'Mark client as checked in / arrived', tags: ['Queue'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Checked in' } } },
    },
    '/queue/{appointmentId}/notify': {
      post: { summary: 'Barber explicit manual notify trigger (idempotent)', tags: ['Queue'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Notified' }, '409': { description: 'Already notified' } } },
    },
    '/queue/{appointmentId}/start': {
      post: { summary: 'Start service on chair (atomic single active service)', tags: ['Queue'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'In service' }, '409': { description: 'Chair busy' } } },
    },
    '/queue/{appointmentId}/complete': {
      post: { summary: 'Complete current service and advance queue', tags: ['Queue'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Completed' } } },
    },
    '/queue/{appointmentId}/skip': {
      post: { summary: 'Skip no-show client', tags: ['Queue'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Skipped' } } },
    },
    '/events/stream': {
      get: { summary: 'Authenticated SSE stream for real-time queue and notification events', tags: ['Real-Time'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'text/event-stream' } } },
    },
    '/notifications/me': {
      get: { summary: 'List client notifications', tags: ['Notifications'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Notifications list' } } },
    },
    '/admin/barbers': {
      get: { summary: 'List barbers and their assigned barber shops (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Barbers list' } } },
      post: { summary: 'Create a new barber account & chair (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Barber created' } } },
    },
    '/admin/barbers/{barberId}/status': {
      patch: { summary: 'Activate or suspend a barber profile (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Barber status updated' } } },
    },
    '/admin/shops': {
      get: { summary: 'List barber shops with wilaya, baladia, and barber counts (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Barber shops list' } } },
      post: { summary: 'Create a barber shop in a wilaya & baladia (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '201': { description: 'Barber shop created' } } },
    },
    '/admin/shops/{shopId}': {
      patch: { summary: 'Update a barber shop, location, or its barbers (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Barber shop updated' } } },
      delete: { summary: 'Delete a barber shop (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Barber shop deleted' } } },
    },
    '/admin/audit-logs': {
      get: { summary: 'Paginated audit logs (admin only)', tags: ['Admin'], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Audit logs' } } },
    },
  },
};
