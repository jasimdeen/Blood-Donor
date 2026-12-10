import express from 'express';
import bcrypt from 'bcryptjs';
import { body, query } from 'express-validator';
import rateLimit from 'express-rate-limit';
import {
  BLOOD_GROUPS,
  GENDERS,
  REQUEST_STATUSES,
  type BloodGroup,
  type Gender,
  type RequestStatus,
} from '../../shared/constants.ts';
import { env } from '../config/env.ts';
import { repository } from '../db/repository.ts';
import {
  requireAdminAuth,
  signAdminToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { handleValidationErrors } from '../middleware/validate.ts';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

function sanitizeCsvCell(val: unknown): string {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function createAdminRoutes() {
  const router = express.Router();

  // ---------------- AUTH (PUBLIC ENTRYPOINTS) ----------------

  // GET /api/admin/auth/status — checks whether an admin account has been configured or claimed
  router.get('/auth/status', async (_req, res) => {
    try {
      const count = await repository.getAdminCount();
      const envConfigured = Boolean(env.adminEmail && env.adminPassword);
      res.json({
        initialized: count > 0 || envConfigured,
        envConfigured,
      });
    } catch {
      res.status(500).json({ error: 'Unable to check admin setup status' });
    }
  });

  // POST /api/admin/auth/setup — one-time first-run admin claim route (locks immediately once claimed or env-configured)
  router.post(
    '/auth/setup',
    authLimiter,
    [
      body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter coordinator name'),
      body('email').isEmail().normalizeEmail().withMessage('Enter a valid admin email'),
      body('password')
        .isString()
        .isLength({ min: 8, max: 100 })
        .withMessage('Password must be at least 8 characters'),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const count = await repository.getAdminCount();
        if (count > 0 || (env.adminEmail && env.adminPassword)) {
          res.status(409).json({ error: 'Admin account is already initialized. Please sign in.' });
          return;
        }
        const passwordHash = await bcrypt.hash(req.body.password, 12);
        const admin = await repository.createInitialAdmin({
          name: req.body.name,
          email: req.body.email,
          passwordHash,
        });
        const token = signAdminToken({ id: admin._id, email: admin.email, role: admin.role });
        res.status(201).json({ token, admin });
      } catch {
        res.status(500).json({ error: 'Could not initialize admin account' });
      }
    }
  );

  // POST /api/admin/auth/login — authenticate admin with email & password
  router.post(
    '/auth/login',
    authLimiter,
    [
      body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
      body('password').isString().notEmpty().withMessage('Password is required'),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const admin = await repository.findAdminByEmail(req.body.email);
        if (!admin) {
          res.status(401).json({ error: 'Invalid email or password' });
          return;
        }
        const valid = await bcrypt.compare(req.body.password, admin.passwordHash);
        if (!valid) {
          res.status(401).json({ error: 'Invalid email or password' });
          return;
        }
        const token = signAdminToken({ id: admin._id, email: admin.email, role: admin.role });
        res.json({
          token,
          admin: {
            _id: admin._id,
            name: admin.name,
            email: admin.email,
            role: admin.role,
          },
        });
      } catch {
        res.status(500).json({ error: 'Authentication failed' });
      }
    }
  );

  // ---------------- PROTECTED ROUTES BELOW ----------------
  router.use(requireAdminAuth);

  // GET /api/admin/me
  router.get('/me', async (req: AuthenticatedRequest, res) => {
    try {
      const admin = req.admin ? await repository.findAdminById(req.admin.id) : null;
      if (!admin) {
        res.status(401).json({ error: 'Admin account not found' });
        return;
      }
      res.json({
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      });
    } catch {
      res.status(500).json({ error: 'Unable to fetch profile' });
    }
  });

  // PUT /api/admin/profile
  router.put(
    '/profile',
    [
      body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter a valid name'),
      body('email').isEmail().normalizeEmail().withMessage('Enter a valid email'),
    ],
    handleValidationErrors,
    async (req: AuthenticatedRequest, res: express.Response) => {
      try {
        if (!req.admin) {
          res.status(401).json({ error: 'Unauthorized' });
          return;
        }
        const updated = await repository.updateAdminProfile(req.admin.id, {
          name: req.body.name,
          email: req.body.email,
        });
        if (!updated) {
          res.status(404).json({ error: 'Admin account not found' });
          return;
        }
        const token = signAdminToken({
          id: updated._id,
          email: updated.email,
          role: updated.role,
        });
        res.json({ admin: updated, token });
      } catch {
        res.status(500).json({ error: 'Unable to update profile' });
      }
    }
  );

  // PUT /api/admin/change-password
  router.put(
    '/change-password',
    [
      body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
      body('newPassword')
        .isString()
        .isLength({ min: 8, max: 100 })
        .withMessage('New password must be at least 8 characters'),
    ],
    handleValidationErrors,
    async (req: AuthenticatedRequest, res: express.Response) => {
      try {
        if (!req.admin) {
          res.status(401).json({ error: 'Unauthorized' });
          return;
        }
        const admin = await repository.findAdminById(req.admin.id);
        if (!admin) {
          res.status(404).json({ error: 'Admin account not found' });
          return;
        }
        const matches = await bcrypt.compare(req.body.currentPassword, admin.passwordHash);
        if (!matches) {
          res.status(400).json({ error: 'Current password is incorrect' });
          return;
        }
        const passwordHash = await bcrypt.hash(req.body.newPassword, 12);
        await repository.updateAdminProfile(admin._id, { passwordHash });
        res.json({ message: 'Password updated successfully' });
      } catch {
        res.status(500).json({ error: 'Unable to change password' });
      }
    }
  );

  // GET /api/admin/dashboard
  router.get('/dashboard', async (_req, res) => {
    try {
      const analytics = await repository.getDashboardAnalytics();
      res.json(analytics);
    } catch {
      res.status(500).json({ error: 'Unable to load dashboard analytics' });
    }
  });

  // ---------------- REQUESTS MANAGEMENT ----------------
  router.get(
    '/requests',
    [
      query('search').optional().isString().trim().isLength({ max: 120 }),
      query('status').optional({ values: 'falsy' }).isIn([...REQUEST_STATUSES]),
      query('urgency').optional({ values: 'falsy' }).isIn(['Normal', 'Urgent', 'Critical']),
      query('bloodGroup').optional({ values: 'falsy' }).isIn([...BLOOD_GROUPS]),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const requests = await repository.listAdminRequests({
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          urgency: typeof req.query.urgency === 'string' ? req.query.urgency : undefined,
          bloodGroup: typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : undefined,
        });
        res.json({ requests });
      } catch {
        res.status(500).json({ error: 'Unable to fetch blood requests' });
      }
    }
  );

  // GET /api/admin/requests/:id/matches — full request details + eligible available matching donors with full mobiles
  router.get('/requests/:id/matches', async (req, res) => {
    try {
      const result = await repository.getRequestWithMatchingDonors(req.params.id);
      if (!result) {
        res.status(404).json({ error: 'Blood request not found' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Unable to fetch matching donors' });
    }
  });

  // PATCH /api/admin/requests/:id/status
  router.patch(
    '/requests/:id/status',
    [body('status').isIn([...REQUEST_STATUSES]).withMessage('Invalid status')],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const updated = await repository.updateRequestStatus(
          req.params.id,
          req.body.status as RequestStatus
        );
        if (!updated) {
          res.status(404).json({ error: 'Blood request not found' });
          return;
        }
        res.json({ request: updated });
      } catch {
        res.status(500).json({ error: 'Unable to update request status' });
      }
    }
  );

  // DELETE /api/admin/requests/:id
  router.delete('/requests/:id', async (req, res) => {
    try {
      const deleted = await repository.deleteRequest(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Blood request not found' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete blood request' });
    }
  });

  // ---------------- DONORS MANAGEMENT ----------------
  router.get(
    '/donors',
    [
      query('search').optional().isString().trim().isLength({ max: 120 }),
      query('bloodGroup').optional({ values: 'falsy' }).isIn([...BLOOD_GROUPS]),
      query('district').optional().isString().trim().isLength({ max: 80 }),
      query('available').optional({ values: 'falsy' }).isIn(['true', 'false']),
      query('verified').optional({ values: 'falsy' }).isIn(['true', 'false']),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const donors = await repository.listAdminDonors({
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
          bloodGroup: typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : undefined,
          district: typeof req.query.district === 'string' ? req.query.district : undefined,
          available: typeof req.query.available === 'string' ? req.query.available : undefined,
          verified: typeof req.query.verified === 'string' ? req.query.verified : undefined,
        });
        res.json({ donors });
      } catch {
        res.status(500).json({ error: 'Unable to load donors' });
      }
    }
  );

  // GET /api/admin/donors/export/csv — export filtered donors list as formula-safe CSV
  router.get('/donors/export/csv', async (req, res) => {
    try {
      const donors = await repository.listAdminDonors({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        bloodGroup: typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : undefined,
        district: typeof req.query.district === 'string' ? req.query.district : undefined,
      });

      const headers = [
        'Name',
        'Age',
        'Gender',
        'Blood Group',
        'Mobile',
        'Email',
        'Area',
        'District',
        'Last Donation Date',
        'Eligibility',
        'Available',
        'Verified',
      ];

      const rows = donors.map((d) =>
        [
          d.name,
          d.age,
          d.gender,
          d.bloodGroup,
          d.mobile,
          d.email,
          d.area,
          d.district,
          d.lastDonationDate ? d.lastDonationDate.slice(0, 10) : 'Never',
          d.eligibility.label,
          d.isAvailable ? 'Yes' : 'No',
          d.isVerified ? 'Yes' : 'No',
        ]
          .map(sanitizeCsvCell)
          .join(',')
      );

      const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="uyirblood-donors.csv"');
      res.send(csvContent);
    } catch {
      res.status(500).json({ error: 'Unable to export CSV' });
    }
  });

  // POST /api/admin/donors — add donor from admin panel
  router.post(
    '/donors',
    [
      body('name').isString().trim().isLength({ min: 2, max: 100 }),
      body('age').isInt({ min: 18, max: 65 }),
      body('gender').isIn([...GENDERS]),
      body('bloodGroup').isIn([...BLOOD_GROUPS]),
      body('mobile').isString().trim().matches(INDIAN_MOBILE_REGEX),
      body('email').optional({ values: 'falsy' }).isEmail().normalizeEmail(),
      body('area').isString().trim().isLength({ min: 2, max: 80 }),
      body('district').isString().trim().isLength({ min: 2, max: 80 }),
      body('lastDonationDate').optional({ values: 'falsy' }).isISO8601(),
      body('isAvailable').optional().isBoolean(),
      body('isVerified').optional().isBoolean(),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const donor = await repository.createDonor({
          name: req.body.name,
          age: Number(req.body.age),
          gender: req.body.gender as Gender,
          bloodGroup: req.body.bloodGroup as BloodGroup,
          mobile: req.body.mobile,
          email: req.body.email || '',
          area: req.body.area,
          district: req.body.district,
          lastDonationDate: req.body.lastDonationDate || null,
          isAvailable: req.body.isAvailable !== false,
          isVerified: Boolean(req.body.isVerified),
        });
        res.status(201).json({ donor });
      } catch {
        res.status(500).json({ error: 'Unable to create donor' });
      }
    }
  );

  // PUT /api/admin/donors/:id — edit donor details or toggle availability/verification
  router.put(
    '/donors/:id',
    [
      body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
      body('age').optional().isInt({ min: 18, max: 65 }),
      body('gender').optional().isIn([...GENDERS]),
      body('bloodGroup').optional().isIn([...BLOOD_GROUPS]),
      body('mobile').optional().isString().trim().matches(INDIAN_MOBILE_REGEX),
      body('email').optional({ values: 'falsy' }).isEmail().normalizeEmail(),
      body('area').optional().isString().trim().isLength({ min: 2, max: 80 }),
      body('district').optional().isString().trim().isLength({ min: 2, max: 80 }),
      body('lastDonationDate').optional({ values: 'null' }).custom((val) => {
        if (val === null || val === '') return true;
        return !Number.isNaN(new Date(val).getTime());
      }),
      body('isAvailable').optional().isBoolean(),
      body('isVerified').optional().isBoolean(),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const patch: Record<string, unknown> = {};
        const fields = [
          'name',
          'age',
          'gender',
          'bloodGroup',
          'mobile',
          'email',
          'area',
          'district',
          'lastDonationDate',
          'isAvailable',
          'isVerified',
        ];
        for (const f of fields) {
          if (f in req.body) {
            patch[f] = f === 'age' ? Number(req.body[f]) : req.body[f];
          }
        }
        const donor = await repository.updateDonor(req.params.id, patch);
        if (!donor) {
          res.status(404).json({ error: 'Donor not found' });
          return;
        }
        res.json({ donor });
      } catch {
        res.status(500).json({ error: 'Unable to update donor' });
      }
    }
  );

  // DELETE /api/admin/donors/:id
  router.delete('/donors/:id', async (req, res) => {
    try {
      const deleted = await repository.deleteDonor(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Donor not found' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete donor' });
    }
  });

  // ---------------- MESSAGES MANAGEMENT ----------------
  router.get('/messages', async (_req, res) => {
    try {
      const messages = await repository.listMessages();
      res.json({ messages });
    } catch {
      res.status(500).json({ error: 'Unable to fetch contact messages' });
    }
  });

  router.patch(
    '/messages/:id/read',
    [body('isRead').isBoolean()],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const updated = await repository.markMessageRead(req.params.id, Boolean(req.body.isRead));
        if (!updated) {
          res.status(404).json({ error: 'Message not found' });
          return;
        }
        res.json({ message: updated });
      } catch {
        res.status(500).json({ error: 'Unable to update message status' });
      }
    }
  );

  router.delete('/messages/:id', async (req, res) => {
    try {
      const deleted = await repository.deleteMessage(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Message not found' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete message' });
    }
  });

  return router;
}
