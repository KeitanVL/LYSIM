import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { sseService } from "./services/sse";
import { webhookService } from "./services/webhooks";
import { insertEventSchema, insertStudentSchema, insertDeviceSchema, insertRuleSchema, insertAlertSchema, insertReportSchema } from "@shared/schema";
import rateLimit from "express-rate-limit";
import { randomUUID } from "crypto";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";

// Authentication middleware
const isAuthenticated = async (req: any, res: any, next: any) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  
  // Development bypass - auto-login as admin
  if (process.env.NODE_ENV === 'development') {
    try {
      const adminUser = await storage.getUserByEmail('admin@escola.com');
      if (adminUser) {
        req.user = adminUser;
        return next();
      }
    } catch (error) {
      console.error('Error fetching admin user for development:', error);
    }
  }
  
  res.status(401).json({ message: "Não autenticado" });
};

// Rate limiting configurations
const publicLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  message: { message: "Too many requests from this IP" }
});

const authLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { message: "Too many authentication attempts" }
});

const eventsLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 600, // 600 requests per minute for devices
  message: { message: "Too many events from this device" }
});

// Middleware for device authentication
const deviceAuth = async (req: Request, res: Response, next: any) => {
  const deviceToken = req.headers['x-device-token'] as string;
  
  if (!deviceToken) {
    return res.status(401).json({ message: "Device token required" });
  }
  
  try {
    const device = await storage.getDeviceByToken(deviceToken);
    if (!device) {
      return res.status(401).json({ message: "Invalid device token" });
    }
    
    (req as any).device = device;
    next();
  } catch (error) {
    res.status(500).json({ message: "Authentication error" });
  }
};

// Middleware for audit logging
const auditLog = (action: string, resource: string) => {
  return async (req: Request, res: Response, next: any) => {
    try {
      const user = (req as any).user;
      if (user?.claims?.sub) {
        await storage.createAuditLog({
          userId: user.id,
          action,
          resource,
          resourceId: req.params.id,
          details: { method: req.method, url: req.url, body: req.body },
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        });
      }
    } catch (error) {
      console.error('Audit log error:', error);
    }
    next();
  };
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);
  
  // Apply CORS and rate limiting
  app.use('/api', publicLimit);
  
  // Configure multer for photo uploads
  const uploadDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'photo-' + uniqueSuffix + path.extname(file.originalname));
      }
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files allowed'), false);
      }
    }
  });
  
  // Photo upload endpoint
  app.post('/api/upload-photo', isAuthenticated, upload.single('photo'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      
      const photoUrl = `/uploads/${req.file.filename}`;
      res.json({ photoUrl });
    } catch (error) {
      console.error('Photo upload error:', error);
      res.status(500).json({ error: 'Failed to upload photo' });
    }
  });
  
  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));
  
  // Auth routes (handled by auth.ts now)
  
  app.post('/api/auth/impersonate/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.id);
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can impersonate" });
      }
      
      const targetUser = await storage.getUser(req.params.userId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Update session to impersonate target user
      req.user = targetUser;
      res.json({ message: "Impersonation started", user: targetUser });
    } catch (error) {
      res.status(500).json({ message: "Impersonation failed" });
    }
  });
  
  // Users endpoints
  app.get('/api/users', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { role, page = 1, pageSize = 50 } = req.query;
      
      let filters: any = {
        page: parseInt(page as string),
        pageSize: parseInt(pageSize as string)
      };
      
      if (role) filters.role = role as string;
      
      // School filtering for non-admins
      if (user?.role !== 'admin') {
        filters.schoolId = user?.schoolId;
      }
      
      const users = await storage.getUsers(filters);
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post('/api/users', isAuthenticated, async (req: any, res) => {
    try {
      const userData = req.body;
      
      // Handle guardian-student linking for responsaveis
      if (userData.role === 'responsavel' && userData.linkedStudentId) {
        // Update the student to link with this guardian
        const student = await storage.getStudent(userData.linkedStudentId);
        if (student) {
          // Create the user first
          const newUser = await storage.createUser(userData);
          
          // Then update the student to link to this guardian
          await storage.updateStudent(userData.linkedStudentId, {
            guardianId: newUser.id
          });
          
          res.status(201).json(newUser);
          return;
        }
      }
      
      const newUser = await storage.createUser(userData);
      res.status(201).json(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(400).json({ message: "Failed to create user", error });
    }
  });

  app.put('/api/users/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userData = req.body;
      const userId = req.params.id;
      
      // Handle guardian-student linking updates
      if (userData.role === 'responsavel' && userData.linkedStudentId) {
        const student = await storage.getStudent(userData.linkedStudentId);
        if (student) {
          await storage.updateStudent(userData.linkedStudentId, {
            guardianId: userId
          });
        }
      }
      
      const updatedUser = await storage.updateUser(userId, userData);
      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(400).json({ message: "Failed to update user", error });
    }
  });

  app.delete('/api/users/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(400).json({ message: "Failed to delete user", error });
    }
  });

  // Schools endpoints
  app.get('/api/schools', isAuthenticated, async (req: any, res) => {
    try {
      const schools = await storage.getSchools();
      res.json(schools);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch schools" });
    }
  });
  
  // Students endpoints
  app.get('/api/students', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { q, grade, classroom, page, pageSize } = req.query;
      
      const filters: any = {
        q: q as string,
        grade: grade as string,
        classroom: classroom as string,
        page: page ? parseInt(page as string) : 1,
        pageSize: pageSize ? parseInt(pageSize as string) : 50
      };
      
      if (user?.role !== 'admin') {
        filters.schoolId = user?.schoolId;
      }
      
      const result = await storage.getStudents(filters);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });
  
  // Students endpoints (Estudantes)
  app.get('/api/students', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { q, grade, classroom, page = 1, pageSize = 50 } = req.query;
      
      // Role-based filtering
      let filters: any = {
        page: parseInt(page as string),
        pageSize: parseInt(pageSize as string)
      };
      
      // Add search filters
      if (q) filters.q = q as string;
      if (grade) filters.grade = grade as string;
      if (classroom) filters.classroom = classroom as string;
      
      // School filtering for non-admins
      if (user?.role !== 'admin') {
        filters.schoolId = user?.schoolId;
      }
      
      // Guardian filtering - responsáveis only see their own students
      if (user?.role === 'responsavel') {
        filters.guardianId = user.id;
      }
      
      const result = await storage.getStudents(filters);
      res.json(result.students);
    } catch (error) {
      console.error('Error fetching students:', error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });
  
  app.get('/api/students/:id', isAuthenticated, auditLog('view', 'student'), async (req: any, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      // Get student stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todayEvents = await storage.getEvents({
        studentId: student.id,
        from: today,
        to: new Date()
      });
      
      res.json({
        ...student,
        stats: {
          eventsToday: todayEvents.events.length,
          lastEvent: todayEvents.events[0] || null
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch student" });
    }
  });
  
  app.post('/api/students', isAuthenticated, auditLog('create', 'student'), async (req: any, res) => {
    try {
      const user = req.user;
      const validatedData = insertStudentSchema.parse({
        ...req.body,
        schoolId: user?.schoolId || req.body.schoolId
      });
      
      const student = await storage.createStudent(validatedData);
      res.status(201).json(student);
    } catch (error) {
      res.status(400).json({ message: "Validation failed", error });
    }
  });
  
  app.put('/api/students/:id', isAuthenticated, auditLog('update', 'student'), async (req: any, res) => {
    try {
      const validatedData = insertStudentSchema.partial().parse(req.body);
      const student = await storage.updateStudent(req.params.id, validatedData);
      res.json(student);
    } catch (error) {
      res.status(400).json({ message: "Update failed", error });
    }
  });
  
  app.delete('/api/students/:id', isAuthenticated, auditLog('delete', 'student'), async (req: any, res) => {
    try {
      await storage.deleteStudent(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(400).json({ message: "Delete failed", error });
    }
  });
  
  // Devices endpoints
  app.get('/api/devices', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      const devices = await storage.getDevices(schoolId);
      res.json(devices);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch devices" });
    }
  });
  
  app.post('/api/devices/register', isAuthenticated, auditLog('create', 'device'), async (req: any, res) => {
    try {
      const user = req.user;
      const validatedData = insertDeviceSchema.parse({
        ...req.body,
        schoolId: user?.schoolId || req.body.schoolId
      });
      
      const device = await storage.createDevice(validatedData);
      
      res.status(201).json({
        device_id: device.id,
        device_token: device.deviceToken,
        installation_command: `curl -H "X-Device-Token: ${device.deviceToken}" -H "X-Device-Secret: ${device.deviceSecret}" ${req.protocol}://${req.get('host')}/api/devices/${device.id}/heartbeat`
      });
    } catch (error) {
      res.status(400).json({ message: "Device registration failed", error });
    }
  });
  
  app.post('/api/devices/:id/heartbeat', deviceAuth, async (req: any, res) => {
    try {
      await storage.updateDeviceHeartbeat(req.params.id);
      res.json({ status: 'ok' });
    } catch (error) {
      res.status(500).json({ message: "Heartbeat update failed" });
    }
  });

  // Terminal Authentication Endpoint
  app.post('/api/terminal/auth', async (req: Request, res: Response) => {
    try {
      const { device_token, device_secret } = req.body;
      
      if (!device_token || !device_secret) {
        return res.status(400).json({ 
          success: false, 
          message: "device_token and device_secret required" 
        });
      }
      
      const device = await storage.authenticateDevice(device_token, device_secret);
      if (!device) {
        return res.status(401).json({ 
          success: false, 
          message: "Invalid credentials" 
        });
      }
      
      // Update device status and last seen
      await storage.updateDeviceStatus(device.id, 'online');
      
      res.json({
        success: true,
        device_id: device.id,
        device_name: device.name,
        location: device.location,
        device_type: device.deviceType,
        access_type: device.accessType,
        configurations: {
          biometric: device.biometricConfig,
          rfid: device.rfidConfig,
          network: device.networkConfig,
          max_failed_attempts: device.maxFailedAttempts,
          lockout_duration: device.lockoutDuration
        },
        server_time: new Date().toISOString()
      });
    } catch (error) {
      console.error('Terminal auth error:', error);
      res.status(500).json({ 
        success: false, 
        message: "Authentication server error" 
      });
    }
  });

  // Terminal Event Submission Endpoint
  app.post('/api/terminal/event', eventsLimit, async (req: Request, res: Response) => {
    try {
      const deviceToken = req.headers['x-device-token'] as string;
      const deviceSecret = req.headers['x-device-secret'] as string;
      
      if (!deviceToken || !deviceSecret) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication headers required" 
        });
      }
      
      // Authenticate device
      const device = await storage.authenticateDevice(deviceToken, deviceSecret);
      if (!device) {
        return res.status(401).json({ 
          success: false, 
          message: "Invalid device credentials" 
        });
      }
      
      const { 
        student_identifier, 
        identification_method, 
        event_type, 
        biometric_data,
        rfid_data,
        qr_data,
        confidence_score,
        timestamp 
      } = req.body;
      
      if (!student_identifier || !identification_method || !event_type) {
        return res.status(400).json({ 
          success: false, 
          message: "student_identifier, identification_method, and event_type required" 
        });
      }
      
      // Find student by identifier
      const student = await storage.getStudentByIdentifier(student_identifier, identification_method);
      if (!student) {
        return res.status(404).json({ 
          success: false, 
          message: "Student not found" 
        });
      }
      
      // Create event
      const eventData = {
        studentId: student.id,
        deviceId: device.id,
        type: event_type,
        method: identification_method,
        metadata: {
          biometric_data,
          rfid_data,
          qr_data,
          confidence_score,
          device_timestamp: timestamp
        },
        timestamp: timestamp ? new Date(timestamp) : new Date()
      };
      
      const event = await storage.createEvent(eventData);
      
      // Send SSE notification
      sseService.broadcast('attendance', {
        event,
        student,
        device
      });
      
      // Trigger webhook notifications if configured
      webhookService.sendNotification({
        type: 'attendance_event',
        student,
        event,
        device
      });
      
      res.json({
        success: true,
        event_id: event.id,
        student_name: student.name,
        event_type: event.type,
        timestamp: event.timestamp,
        message: `${event.type === 'entry' ? 'Entrada' : 'Saída'} registrada com sucesso`
      });
      
    } catch (error) {
      console.error('Terminal event error:', error);
      res.status(500).json({ 
        success: false, 
        message: "Event processing error" 
      });
    }
  });

  // Terminal Configuration Sync Endpoint
  app.get('/api/terminal/config', async (req: Request, res: Response) => {
    try {
      const deviceToken = req.headers['x-device-token'] as string;
      const deviceSecret = req.headers['x-device-secret'] as string;
      
      if (!deviceToken || !deviceSecret) {
        return res.status(401).json({ 
          success: false, 
          message: "Authentication headers required" 
        });
      }
      
      const device = await storage.authenticateDevice(deviceToken, deviceSecret);
      if (!device) {
        return res.status(401).json({ 
          success: false, 
          message: "Invalid device credentials" 
        });
      }
      
      res.json({
        success: true,
        device_config: {
          name: device.name,
          location: device.location,
          device_type: device.deviceType,
          access_type: device.accessType,
          is_active: device.isActive,
          auto_reboot: device.autoReboot,
          reboot_time: device.rebootTime,
          biometric_config: device.biometricConfig,
          rfid_config: device.rfidConfig,
          qr_config: device.qrConfig,
          network_config: device.networkConfig,
          security: {
            max_failed_attempts: device.maxFailedAttempts,
            lockout_duration: device.lockoutDuration
          },
          allowed_time_slots: device.allowedTimeSlots
        },
        last_updated: device.updatedAt
      });
      
    } catch (error) {
      console.error('Terminal config error:', error);
      res.status(500).json({ 
        success: false, 
        message: "Configuration sync error" 
      });
    }
  });
  
  // Events endpoints
  app.post('/api/events', eventsLimit, deviceAuth, async (req: any, res) => {
    try {
      const traceId = randomUUID();
      
      const validatedData = insertEventSchema.parse({
        ...req.body,
        deviceId: req.device.id,
        traceId,
        timestamp: req.body.timestamp ? new Date(req.body.timestamp) : new Date()
      });
      
      // Validate student exists and belongs to same school as device
      const student = await storage.getStudent(validatedData.studentId);
      if (!student || student.schoolId !== req.device.schoolId) {
        return res.status(400).json({ 
          id: null,
          accepted: false, 
          reason: "Student not found or not in same school",
          trace_id: traceId
        });
      }
      
      const event = await storage.createEvent(validatedData);
      
      // Broadcast to real-time clients
      sseService.broadcastNewEvent(event);
      
      // Send webhook notification
      webhookService.sendNotification(event);
      
      res.status(201).json({
        id: event.id,
        accepted: true,
        trace_id: traceId
      });
    } catch (error) {
      console.error('Event creation error:', error);
      res.status(400).json({ 
        id: null,
        accepted: false, 
        reason: "Validation failed",
        trace_id: randomUUID()
      });
    }
  });
  
  app.get('/api/events', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { from, to, student, device, type, page, pageSize } = req.query;
      
      const filters: any = {
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
        studentId: student as string,
        deviceId: device as string,
        type: type as string,
        page: page ? parseInt(page as string) : 1,
        pageSize: pageSize ? parseInt(pageSize as string) : 50
      };
      
      if (user?.role !== 'admin') {
        filters.schoolId = user?.schoolId;
      }
      
      const result = await storage.getEvents(filters);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });
  
  // SSE endpoint for real-time events
  app.get('/api/events/stream', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      sseService.addClient(req, res, schoolId);
    } catch (error) {
      res.status(500).json({ message: "Failed to establish SSE connection" });
    }
  });
  
  // Rules endpoints
  app.get('/api/rules', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      const rules = await storage.getRules(schoolId);
      res.json(rules);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rules" });
    }
  });
  
  app.post('/api/rules', isAuthenticated, auditLog('create', 'rule'), async (req: any, res) => {
    try {
      const user = req.user;
      const validatedData = insertRuleSchema.parse({
        ...req.body,
        schoolId: user?.schoolId || req.body.schoolId
      });
      
      const rule = await storage.createRule(validatedData);
      res.status(201).json(rule);
    } catch (error) {
      res.status(400).json({ message: "Rule creation failed", error });
    }
  });
  
  app.put('/api/rules/:id', isAuthenticated, auditLog('update', 'rule'), async (req: any, res) => {
    try {
      const validatedData = insertRuleSchema.partial().parse(req.body);
      const rule = await storage.updateRule(req.params.id, validatedData);
      res.json(rule);
    } catch (error) {
      res.status(400).json({ message: "Rule update failed", error });
    }
  });
  
  app.delete('/api/rules/:id', isAuthenticated, auditLog('delete', 'rule'), async (req: any, res) => {
    try {
      await storage.deleteRule(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Rule deletion failed" });
    }
  });
  
  // Alerts endpoints
  app.get('/api/alerts', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { level, from, to, rule, page, pageSize } = req.query;
      
      const filters: any = {
        level: level as string,
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
        ruleId: rule as string,
        page: page ? parseInt(page as string) : 1,
        pageSize: pageSize ? parseInt(pageSize as string) : 50
      };
      
      if (user?.role !== 'admin') {
        filters.schoolId = user?.schoolId;
      }
      
      const result = await storage.getAlerts(filters);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });
  
  app.post('/api/alerts/:id/retry', isAuthenticated, auditLog('retry', 'alert'), async (req: any, res) => {
    try {
      // Reactivate notification for this alert
      const alert = await storage.updateAlert(req.params.id, {
        isAnalyzed: false,
        analyzedAt: null
      });
      
      res.json({ message: "Alert retry initiated", alert });
    } catch (error) {
      res.status(500).json({ message: "Alert retry failed" });
    }
  });
  
  // Reports endpoints
  app.get('/api/reports', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      const reports = await storage.getReports(schoolId);
      res.json(reports);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });
  
  app.post('/api/reports', isAuthenticated, auditLog('create', 'report'), async (req: any, res) => {
    try {
      const user = req.user;
      const validatedData = insertReportSchema.parse({
        ...req.body,
        scheduledBy: req.user.id,
        schoolId: user?.schoolId || req.body.schoolId
      });
      
      const report = await storage.createReport(validatedData);
      
      // Send to n8n for processing
      await webhookService.sendReportRequest(report);
      
      res.status(201).json(report);
    } catch (error) {
      res.status(400).json({ message: "Report creation failed", error });
    }
  });
  
  // Audit logs endpoints
  app.get('/api/audit-logs', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      const { userId, action, from, to, page, pageSize } = req.query;
      
      const filters = {
        userId: userId as string,
        action: action as string,
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
        page: page ? parseInt(page as string) : 1,
        pageSize: pageSize ? parseInt(pageSize as string) : 50
      };
      
      const result = await storage.getAuditLogs(filters);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });
  
  // KPI/Analytics endpoints
  app.get('/api/kpis', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      const date = req.query.date ? new Date(req.query.date as string) : new Date();
      
      const kpis = await storage.getKPIs(schoolId, date);
      res.json(kpis);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch KPIs" });
    }
  });
  
  app.get('/api/stats/methods', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      const { from, to } = req.query;
      
      const stats = await storage.getMethodStats(
        schoolId,
        from ? new Date(from as string) : undefined,
        to ? new Date(to as string) : undefined
      );
      
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch method stats" });
    }
  });
  
  app.get('/api/stats/classrooms', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      const { from, to } = req.query;
      
      const stats = await storage.getClassroomStats(
        schoolId,
        from ? new Date(from as string) : undefined,
        to ? new Date(to as string) : undefined
      );
      
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch classroom stats" });
    }
  });
  
  // User management endpoints (Admin only)
  app.get('/api/users', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      
      // Only admins and directors can view all users
      if (!['admin', 'diretor'].includes(user?.role)) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
  
  app.post('/api/users', isAuthenticated, auditLog('create', 'user'), async (req: any, res) => {
    try {
      const currentUser = req.user;
      
      // Only admins and directors can create users
      if (!['admin', 'diretor'].includes(currentUser?.role)) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      const userData = {
        ...req.body,
        createdBy: currentUser.id,
        schoolId: currentUser.role === 'admin' ? req.body.schoolId : currentUser.schoolId
      };
      
      const newUser = await storage.createUser(userData);
      res.status(201).json(newUser);
    } catch (error: any) {
      if (error.code === '23505') {
        res.status(400).json({ message: "Email já está em uso" });
      } else {
        res.status(500).json({ message: "Failed to create user" });
      }
    }
  });
  
  app.put('/api/users/:id', isAuthenticated, auditLog('update', 'user'), async (req: any, res) => {
    try {
      const currentUser = req.user;
      const userId = req.params.id;
      
      // Only admins and directors can update users
      if (!['admin', 'diretor'].includes(currentUser?.role)) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      const existingUser = await storage.getUser(userId);
      if (!existingUser) {
        return res.status(404).json({ message: "Usuário não encontrado" });
      }
      
      const updatedUser = await storage.updateUser(userId, req.body);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });
  
  app.delete('/api/users/:id', isAuthenticated, auditLog('delete', 'user'), async (req: any, res) => {
    try {
      const currentUser = req.user;
      const userId = req.params.id;
      
      // Only admins can delete users
      if (currentUser?.role !== 'admin') {
        return res.status(403).json({ message: "Apenas administradores podem remover usuários" });
      }
      
      if (userId === currentUser.id) {
        return res.status(400).json({ message: "Não é possível remover a própria conta" });
      }
      
      await storage.deleteUser(userId);
      res.json({ message: "Usuário removido com sucesso" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Statistics endpoints for charts (removed duplicate)
  
  app.get('/api/stats/classrooms', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      const stats = await storage.getClassroomStats(schoolId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch classroom statistics" });
    }
  });
  
  app.get('/api/stats/hourly', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { date } = req.query;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      const targetDate = date ? new Date(date as string) : new Date();
      const stats = await storage.getHourlyStats(schoolId, targetDate);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch hourly statistics" });
    }
  });
  
  app.get('/api/stats/attendance-trends', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { days = 7 } = req.query;
      const schoolId = user?.role === 'admin' ? undefined : user?.schoolId;
      
      const stats = await storage.getAttendanceTrends(schoolId, parseInt(days as string));
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attendance trends" });
    }
  });

  // Guardian portal endpoints - for parents/responsaveis only
  app.get('/api/guardian/students', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      
      // Only responsaveis can access this endpoint
      if (user?.role !== 'responsavel') {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      // Get students where this user is the guardian
      const { students } = await storage.getStudents({ guardianId: user.id });
      res.json(students);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch guardian students" });
    }
  });
  
  app.get('/api/guardian/events', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { from, to } = req.query;
      
      // Only responsaveis can access this endpoint
      if (user?.role !== 'responsavel') {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      // Get students of this guardian
      const { students } = await storage.getStudents({ guardianId: user.id });
      const studentIds = students.map(s => s.id);
      
      if (studentIds.length === 0) {
        return res.json({ events: [], total: 0 });
      }
      
      // Get events for guardian's students
      const events = await storage.getEventsForStudents({
        studentIds,
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
      });
      
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch guardian events" });
    }
  });

  // Student Identification endpoints
  app.get('/api/students/:studentId/identifications', isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user;
      const { studentId } = req.params;
      
      // Check if user can access this student
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Aluno não encontrado" });
      }
      
      // Role-based access control
      if (user?.role === 'responsavel' && student.guardianId !== user.id) {
        return res.status(403).json({ message: "Acesso negado" });
      } else if (user?.role !== 'admin' && user?.role !== 'responsavel' && student.schoolId !== user?.schoolId) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      const identifications = await storage.getStudentIdentifications(studentId);
      res.json(identifications);
    } catch (error) {
      res.status(500).json({ message: "Falha ao buscar identificações do aluno" });
    }
  });

  app.post('/api/students/:studentId/identifications', isAuthenticated, auditLog('create', 'student_identification'), async (req: any, res) => {
    try {
      const user = req.user;
      const { studentId } = req.params;
      const { type, identifier, enrollmentData, quality } = req.body;
      
      // Check if user can modify this student
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Aluno não encontrado" });
      }
      
      // Only school staff can create identifications
      if (!['admin', 'diretor', 'coordenador', 'professor', 'secretario', 'porteiro'].includes(user?.role)) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      if (user?.role !== 'admin' && student.schoolId !== user?.schoolId) {
        return res.status(403).json({ message: "Acesso negado" });
      }

      // Check if identification already exists for this type
      const existing = await storage.getStudentIdentificationByType(studentId, type);
      if (existing) {
        return res.status(400).json({ message: "Aluno já possui identificação deste tipo" });
      }

      const identification = await storage.createStudentIdentification({
        studentId,
        type,
        identifier,
        enrollmentData,
        quality,
        enrolledBy: user.id
      });
      
      res.status(201).json(identification);
    } catch (error) {
      res.status(500).json({ message: "Falha ao criar identificação" });
    }
  });

  app.put('/api/identifications/:id', isAuthenticated, auditLog('update', 'student_identification'), async (req: any, res) => {
    try {
      const user = req.user;
      const { id } = req.params;
      const updates = req.body;
      
      // Get current identification
      const identifications = await storage.getStudentIdentifications(''); // We'll need to modify this
      const identification = identifications.find(i => i.id === id);
      if (!identification) {
        return res.status(404).json({ message: "Identificação não encontrada" });
      }
      
      // Get student
      const student = await storage.getStudent(identification.studentId);
      if (!student) {
        return res.status(404).json({ message: "Aluno não encontrado" });
      }
      
      // Only school staff can update identifications
      if (!['admin', 'diretor', 'coordenador', 'professor', 'secretario', 'porteiro'].includes(user?.role)) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      if (user?.role !== 'admin' && student.schoolId !== user?.schoolId) {
        return res.status(403).json({ message: "Acesso negado" });
      }

      const updated = await storage.updateStudentIdentification(id, updates);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Falha ao atualizar identificação" });
    }
  });

  app.delete('/api/identifications/:id', isAuthenticated, auditLog('delete', 'student_identification'), async (req: any, res) => {
    try {
      const user = req.user;
      const { id } = req.params;
      
      // Get identification and check access (similar to update)
      // Only admins and directors can delete identifications
      if (!['admin', 'diretor'].includes(user?.role)) {
        return res.status(403).json({ message: "Apenas administradores e diretores podem remover identificações" });
      }

      await storage.deleteStudentIdentification(id);
      res.json({ message: "Identificação removida com sucesso" });
    } catch (error) {
      res.status(500).json({ message: "Falha ao remover identificação" });
    }
  });

  // Device API for event registration
  app.post('/api/device/identify', async (req, res) => {
    try {
      const { deviceToken, identifier, method, confidence } = req.body;
      
      if (!deviceToken || !identifier || !method) {
        return res.status(400).json({ message: "Token do dispositivo, identificador e método são obrigatórios" });
      }
      
      // Authenticate device
      const device = await storage.getDeviceByToken(deviceToken);
      if (!device) {
        return res.status(401).json({ message: "Dispositivo não autorizado" });
      }
      
      // Find student by identifier
      const student = await storage.findStudentByIdentifier(identifier, method);
      if (!student) {
        return res.status(404).json({ message: "Aluno não encontrado" });
      }
      
      // Update device heartbeat
      await storage.updateDeviceHeartbeat(device.id);
      
      // Return student info for device to create event
      res.json({
        student: {
          id: student.id,
          name: student.name,
          ra: student.ra,
          grade: student.grade,
          classroom: student.classroom
        },
        device: {
          id: device.id,
          name: device.name,
          location: device.location
        },
        confidence: confidence || 1.0
      });
    } catch (error) {
      res.status(500).json({ message: "Falha na identificação" });
    }
  });

  // QR Code generation for students
  app.post('/api/students/:studentId/generate-qr', isAuthenticated, auditLog('create', 'qr_code'), async (req: any, res) => {
    try {
      const user = req.user;
      const { studentId } = req.params;
      
      // Check if user can modify this student
      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Aluno não encontrado" });
      }
      
      // Only school staff can generate QR codes
      if (!['admin', 'diretor', 'coordenador', 'professor', 'secretario', 'porteiro'].includes(user?.role)) {
        return res.status(403).json({ message: "Acesso negado" });
      }
      
      if (user?.role !== 'admin' && student.schoolId !== user?.schoolId) {
        return res.status(403).json({ message: "Acesso negado" });
      }

      // Generate unique QR code for student
      const qrData = `ESCOLA_MONITOR:${student.id}:${student.ra}:${Date.now()}`;
      const qrHash = Buffer.from(qrData).toString('base64');

      // Check if student already has QR identification
      const existingQR = await storage.getStudentIdentificationByType(studentId, 'qr');
      
      let identification;
      if (existingQR) {
        // Update existing QR code
        identification = await storage.updateStudentIdentification(existingQR.id, {
          identifier: qrHash,
          enrollmentData: { qrData, generatedAt: new Date().toISOString() },
          enrolledBy: user.id
        });
      } else {
        // Create new QR identification
        identification = await storage.createStudentIdentification({
          studentId,
          type: 'qr',
          identifier: qrHash,
          enrollmentData: { qrData, generatedAt: new Date().toISOString() },
          enrolledBy: user.id
        });
      }
      
      res.json({
        identification,
        qrCode: qrHash,
        qrData: qrData,
        student: {
          id: student.id,
          name: student.name,
          ra: student.ra,
          classroom: student.classroom
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Falha ao gerar QR Code" });
    }
  });

  // Webhook endpoints for n8n integration
  app.post('/api/webhooks/n8n/notify', async (req: Request, res: Response) => {
    try {
      await webhookService.handleNotificationConfirmation(req.body);
      res.json({ status: 'ok' });
    } catch (error) {
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });
  
  app.post('/api/webhooks/n8n/sync-guardian', async (req: Request, res: Response) => {
    try {
      await webhookService.syncGuardian(req.body);
      res.json({ status: 'ok' });
    } catch (error) {
      res.status(500).json({ message: "Guardian sync failed" });
    }
  });

  // Photo upload routes
  app.post("/api/upload/photo", isAuthenticated, async (req: any, res: any) => {
    try {
      // For now, just generate a mock URL - in production this would handle actual file upload
      const photoUrl = `/uploads/photos/${randomUUID()}.jpg`;
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 500));
      
      res.json({ photoUrl });
    } catch (error) {
      console.error('Error uploading photo:', error);
      res.status(500).json({ message: "Erro ao fazer upload da foto" });
    }
  });

  // Classrooms routes
  app.get("/api/classrooms", isAuthenticated, async (req: any, res: any) => {
    try {
      const classrooms = await storage.getClassrooms();
      res.json(classrooms);
    } catch (error) {
      console.error('Error fetching classrooms:', error);
      res.status(500).json({ message: "Erro ao carregar turmas" });
    }
  });

  app.post("/api/classrooms", isAuthenticated, async (req: any, res: any) => {
    try {
      const classroom = await storage.createClassroom(req.body);
      res.status(201).json(classroom);
    } catch (error) {
      console.error('Error creating classroom:', error);
      res.status(500).json({ message: "Erro ao criar turma" });
    }
  });

  app.put("/api/classrooms/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      const classroom = await storage.updateClassroom(req.params.id, req.body);
      res.json(classroom);
    } catch (error) {
      console.error('Error updating classroom:', error);
      res.status(500).json({ message: "Erro ao atualizar turma" });
    }
  });

  app.delete("/api/classrooms/:id", isAuthenticated, async (req: any, res: any) => {
    try {
      await storage.deleteClassroom(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting classroom:', error);
      res.status(500).json({ message: "Erro ao deletar turma" });
    }
  });
  
  const httpServer = createServer(app);
  return httpServer;
}
