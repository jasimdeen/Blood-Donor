import express from 'express';
import { body, query } from 'express-validator';
import rateLimit from 'express-rate-limit';
import type { Server as SocketIOServer } from 'socket.io';
import {
  BLOOD_GROUPS,
  GENDERS,
  URGENCY_LEVELS,
  type BloodGroup,
  type Gender,
  type UrgencyLevel,
} from '../../shared/constants.ts';
import { repository } from '../db/repository.ts';
import { handleValidationErrors } from '../middleware/validate.ts';
import { sendAdminRequestNotification } from '../services/mailer.ts';

const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions from this device. Please try again in 15 minutes.' },
});

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export function createPublicRoutes(io: SocketIOServer) {
  const router = express.Router();

  // GET /api/stats — public live counters and blood group counts
  router.get('/stats', async (_req, res) => {
    try {
      const stats = await repository.getPublicStats();
      res.json(stats);
    } catch {
      res.status(500).json({ error: 'Unable to load blood donor statistics' });
    }
  });

  // GET /api/donors — public paginated donor search (mobile numbers strictly masked)
  router.get(
    '/donors',
    [
      query('district').optional().isString().trim().isLength({ max: 80 }),
      query('area').optional().isString().trim().isLength({ max: 80 }),
      query('bloodGroup')
        .optional({ values: 'falsy' })
        .isIn([...BLOOD_GROUPS]),
      query('availableOnly').optional().isIn(['true', 'false']),
      query('page').optional().isInt({ min: 1, max: 500 }),
      query('limit').optional().isInt({ min: 1, max: 50 }),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const result = await repository.queryPublicDonors({
          district: typeof req.query.district === 'string' ? req.query.district : undefined,
          area: typeof req.query.area === 'string' ? req.query.area : undefined,
          bloodGroup: typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : undefined,
          availableOnly: req.query.availableOnly === 'true',
          page: req.query.page ? Number(req.query.page) : 1,
          limit: req.query.limit ? Number(req.query.limit) : 9,
        });
        res.json(result);
      } catch {
        res.status(500).json({ error: 'Unable to fetch donors' });
      }
    }
  );

  // POST /api/donors — public donor registration
  router.post(
    '/donors',
    submissionLimiter,
    [
      body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter a valid full name'),
      body('age')
        .isInt({ min: 18, max: 65 })
        .withMessage('Donors must be between 18 and 65 years old'),
      body('gender').isIn([...GENDERS]).withMessage('Select a valid gender'),
      body('bloodGroup').isIn([...BLOOD_GROUPS]).withMessage('Select a valid blood group'),
      body('mobile')
        .isString()
        .trim()
        .matches(INDIAN_MOBILE_REGEX)
        .withMessage('Enter a valid 10-digit Indian mobile number starting with 6-9'),
      body('email')
        .optional({ values: 'falsy' })
        .isEmail()
        .normalizeEmail()
        .withMessage('Enter a valid email address'),
      body('area').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Select or enter your area/town'),
      body('district').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Select your district'),
      body('lastDonationDate')
        .optional({ values: 'falsy' })
        .isISO8601()
        .withMessage('Enter a valid donation date')
        .custom((value) => {
          if (new Date(value).getTime() > Date.now()) {
            throw new Error('Last donation date cannot be in the future');
          }
          return true;
        }),
      body('isAvailable').optional().isBoolean(),
      body('consent')
        .equals('true')
        .optional({ nullable: true }),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        if (req.body.consent !== true && req.body.consent !== 'true') {
          res.status(400).json({ error: 'Donor consent is required to register' });
          return;
        }
        const created = await repository.createDonor({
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
          isVerified: false,
        });

        // Return sanitized public view (never echo raw mobile in public response)
        const { mobile: _mobile, email: _email, ...publicSafe } = created;
        res.status(201).json({
          message: 'Thank you for registering as a voluntary blood donor.',
          donor: publicSafe,
        });
      } catch {
        res.status(500).json({ error: 'Could not complete donor registration' });
      }
    }
  );

  // POST /api/requests — public blood request submission + Socket.io alert + email alert
  router.post(
    '/requests',
    submissionLimiter,
    [
      body('receiverName')
        .isString()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Enter receiver or patient name'),
      body('mobile')
        .isString()
        .trim()
        .matches(INDIAN_MOBILE_REGEX)
        .withMessage('Enter a valid 10-digit Indian mobile number'),
      body('bloodGroup').isIn([...BLOOD_GROUPS]).withMessage('Select a valid blood group'),
      body('units')
        .isInt({ min: 1, max: 10 })
        .withMessage('Units needed must be between 1 and 10'),
      body('hospital')
        .isString()
        .trim()
        .isLength({ min: 2, max: 150 })
        .withMessage('Enter hospital name'),
      body('area').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter town or area'),
      body('district').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Select district'),
      body('urgency').isIn([...URGENCY_LEVELS]).withMessage('Select urgency level'),
      body('requiredDate').isISO8601().withMessage('Select required date'),
      body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
      body('donorId').optional({ values: 'falsy' }).isString().trim().isLength({ max: 64 }),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const created = await repository.createBloodRequest({
          receiverName: req.body.receiverName,
          mobile: req.body.mobile,
          bloodGroup: req.body.bloodGroup as BloodGroup,
          units: Number(req.body.units),
          hospital: req.body.hospital,
          area: req.body.area,
          district: req.body.district,
          urgency: req.body.urgency as UrgencyLevel,
          requiredDate: req.body.requiredDate,
          note: req.body.note || '',
          donorId: req.body.donorId || null,
        });

        // Emit real-time alert exclusively to authenticated admin sockets
        io.to('admins').emit('request:created', created);

        // Send email alert asynchronously (never blocks or fails the request)
        const mailResult = await sendAdminRequestNotification(created);

        res.status(201).json({
          message:
            'Your blood request has been sent to our coordination desk. Our admin team will contact matching donors shortly.',
          requestId: created._id,
          emailNotified: mailResult.sent,
        });
      } catch {
        res.status(500).json({ error: 'Unable to submit blood request' });
      }
    }
  );

  // POST /api/contact — save contact message for admin review
  router.post(
    '/contact',
    submissionLimiter,
    [
      body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter your name'),
      body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
      body('subject')
        .isString()
        .trim()
        .isLength({ min: 3, max: 160 })
        .withMessage('Enter a short subject'),
      body('message')
        .isString()
        .trim()
        .isLength({ min: 10, max: 2000 })
        .withMessage('Message must be at least 10 characters'),
    ],
    handleValidationErrors,
    async (req: express.Request, res: express.Response) => {
      try {
        const saved = await repository.createContactMessage({
          name: req.body.name,
          email: req.body.email,
          subject: req.body.subject,
          message: req.body.message,
        });

        io.to('admins').emit('message:created', saved);

        res.status(201).json({
          message: 'Your message has been received. Our team will respond soon.',
          id: saved._id,
        });
      } catch {
        res.status(500).json({ error: 'Unable to send message right now' });
      }
    }
  );

  return router;
}
