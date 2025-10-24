import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  pgEnum,
  decimal,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User roles enum - Sistema educacional completo
export const userRoleEnum = pgEnum('user_role', [
  'admin',        // Administrador do sistema
  'diretor',      // Diretor da escola
  'coordenador',  // Coordenador pedagógico
  'professor',    // Professor
  'secretario',   // Secretário escolar
  'porteiro',     // Porteiro/Segurança
  'funcionario',  // Funcionário genérico
  'responsavel'   // Responsável pelo aluno
]);
export const eventTypeEnum = pgEnum('event_type', ['entry', 'exit']);
export const identificationMethodEnum = pgEnum('identification_method', ['biometry', 'rfid', 'qr']);
export const alertLevelEnum = pgEnum('alert_level', ['info', 'warning', 'critical']);
export const deviceStatusEnum = pgEnum('device_status', ['online', 'offline']);
export const deviceTypeEnum = pgEnum('device_type', ['biometric', 'rfid', 'qr_code', 'hybrid']);
export const deviceAccessTypeEnum = pgEnum('device_access_type', ['entry', 'exit', 'both']);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  name: varchar("name").notNull(), // Nome completo
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").notNull().default('responsavel'),
  phone: varchar("phone").notNull(), // Telefone obrigatório para responsáveis
  cpf: varchar("cpf"), // Para funcionários da escola
  matricula: varchar("matricula"), // Matrícula funcional para professores/funcionários
  department: varchar("department"), // Departamento/Setor para funcionários
  materia: varchar("materia"), // Matéria específica para professores
  permissions: jsonb("permissions"), // Permissões específicas do usuário
  workSchedule: jsonb("work_schedule"), // Horário de trabalho para funcionários
  isActive: boolean("is_active").notNull().default(true),
  schoolId: varchar("school_id"),
  createdBy: varchar("created_by"), // Quem criou o usuário
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Schools/Units table
export const schools = pgTable("schools", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  address: text("address"),
  phone: varchar("phone"),
  email: varchar("email"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Classrooms/Turmas table
export const classrooms = pgTable("classrooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(), // Ex: "3ºA", "2ºB"
  grade: varchar("grade").notNull(), // Ex: "1º Ano", "2º Ano"
  shift: varchar("shift").notNull(), // Turno: manhã, tarde, noite
  maxStudents: integer("max_students").default(30),
  schoolId: varchar("school_id").notNull(),
  teacherId: varchar("teacher_id"), // Professor responsável
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Students table
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  ra: varchar("ra").notNull().unique(), // Academic Record Number
  grade: varchar("grade").notNull(), // Serie
  classroom: varchar("classroom").notNull(), // Turma
  photoUrl: varchar("photo_url"),
  guardianId: varchar("guardian_id").notNull(), // Responsável obrigatório
  schoolId: varchar("school_id").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  tags: text("tags").array(), // RFID tags, etc.
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Student Identifications table - Stores biometric, RFID, and QR code data
export const studentIdentifications = pgTable("student_identifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull(),
  type: identificationMethodEnum("type").notNull(),
  identifier: text("identifier").notNull(), // Hash/ID for biometry, RFID tag, QR code
  enrollmentData: jsonb("enrollment_data"), // Biometric template, RFID details, etc.
  quality: decimal("quality", { precision: 5, scale: 4 }), // Quality score for biometrics
  isActive: boolean("is_active").notNull().default(true),
  enrolledBy: varchar("enrolled_by"), // Who registered this identification
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  lastUsed: timestamp("last_used"),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Devices/Terminals table
export const devices = pgTable("devices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  location: varchar("location"), // Physical location
  deviceType: deviceTypeEnum("device_type").notNull().default('hybrid'), // biometric, rfid, qr_code, hybrid
  accessType: deviceAccessTypeEnum("access_type").notNull().default('both'), // entry, exit, both
  deviceToken: varchar("device_token").notNull().unique(),
  deviceSecret: varchar("device_secret").notNull(),
  status: deviceStatusEnum("status").notNull().default('offline'),
  version: varchar("version"),
  // Configurações específicas por tipo de terminal
  biometricConfig: jsonb("biometric_config"), // { threshold: 0.7, template_format: 'ISO', max_enrollments: 10 }
  rfidConfig: jsonb("rfid_config"), // { frequency: '13.56MHz', protocol: 'ISO14443A', read_distance: 10 }
  qrConfig: jsonb("qr_config"), // { format: 'QR', encryption: 'AES256', expiry_minutes: 5 }
  networkConfig: jsonb("network_config"), // { ip: '192.168.1.100', port: 8080, ssl: true }
  // Configurações gerais
  isActive: boolean("is_active").notNull().default(true),
  autoReboot: boolean("auto_reboot").notNull().default(false),
  rebootTime: varchar("reboot_time"), // "02:00" - horário para reinicialização automática
  allowedTimeSlots: jsonb("allowed_time_slots"), // Horários permitidos para funcionamento
  maxFailedAttempts: integer("max_failed_attempts").default(3),
  lockoutDuration: integer("lockout_duration").default(300), // segundos
  schoolId: varchar("school_id").notNull(),
  lastSeenAt: timestamp("last_seen_at"),
  lastRebootAt: timestamp("last_reboot_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Events table
export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull(),
  deviceId: varchar("device_id").notNull(),
  type: eventTypeEnum("type").notNull(),
  method: identificationMethodEnum("method").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  confidenceScore: decimal("confidence_score", { precision: 5, scale: 4 }),
  rawPayload: jsonb("raw_payload"),
  accepted: boolean("accepted").notNull().default(true),
  reason: text("reason"),
  traceId: varchar("trace_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Rules table
export const rules = pgTable("rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  conditions: jsonb("conditions").notNull(), // Rule conditions as JSON
  actions: jsonb("actions").notNull(), // Actions to execute as JSON
  isActive: boolean("is_active").notNull().default(true),
  schoolId: varchar("school_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Alerts table
export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  level: alertLevelEnum("level").notNull(),
  message: text("message").notNull(),
  studentId: varchar("student_id"),
  eventId: varchar("event_id"),
  ruleId: varchar("rule_id"),
  schoolId: varchar("school_id").notNull(),
  channels: text("channels").array(), // Delivery channels
  deliveredAt: timestamp("delivered_at"),
  analyzedAt: timestamp("analyzed_at"),
  isAnalyzed: boolean("is_analyzed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Audit logs table
export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  action: varchar("action").notNull(),
  resource: varchar("resource").notNull(),
  resourceId: varchar("resource_id"),
  details: jsonb("details"),
  ipAddress: varchar("ip_address"),
  userAgent: varchar("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Reports table
export const reports = pgTable("reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  type: varchar("type").notNull(),
  filters: jsonb("filters").notNull(),
  deliveryEmails: text("delivery_emails").array(),
  deliveryPhones: text("delivery_phones").array(),
  scheduledBy: varchar("scheduled_by"),
  schoolId: varchar("school_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Webhook logs table
export const webhookLogs = pgTable("webhook_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id"),
  url: varchar("url").notNull(),
  payload: jsonb("payload").notNull(),
  response: jsonb("response"),
  statusCode: integer("status_code"),
  attempts: integer("attempts").notNull().default(1),
  lastAttemptAt: timestamp("last_attempt_at").defaultNow(),
  deliveredAt: timestamp("delivered_at"),
  success: boolean("success").notNull().default(false),
  error: text("error"),
  traceId: varchar("trace_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  school: one(schools, {
    fields: [users.schoolId],
    references: [schools.id],
  }),
  studentsAsGuardian: many(students),
  auditLogs: many(auditLogs),
}));

export const schoolsRelations = relations(schools, ({ many }) => ({
  users: many(users),
  students: many(students),
  devices: many(devices),
  rules: many(rules),
  alerts: many(alerts),
  reports: many(reports),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  guardian: one(users, {
    fields: [students.guardianId],
    references: [users.id],
  }),
  school: one(schools, {
    fields: [students.schoolId],
    references: [schools.id],
  }),
  events: many(events),
  alerts: many(alerts),
  identifications: many(studentIdentifications),
}));

export const studentIdentificationsRelations = relations(studentIdentifications, ({ one }) => ({
  student: one(students, {
    fields: [studentIdentifications.studentId],
    references: [students.id],
  }),
  enrolledByUser: one(users, {
    fields: [studentIdentifications.enrolledBy],
    references: [users.id],
  }),
}));

export const devicesRelations = relations(devices, ({ one, many }) => ({
  school: one(schools, {
    fields: [devices.schoolId],
    references: [schools.id],
  }),
  events: many(events),
}));

export const eventsRelations = relations(events, ({ one }) => ({
  student: one(students, {
    fields: [events.studentId],
    references: [students.id],
  }),
  device: one(devices, {
    fields: [events.deviceId],
    references: [devices.id],
  }),
  alerts: one(alerts, {
    fields: [events.id],
    references: [alerts.eventId],
  }),
}));

export const rulesRelations = relations(rules, ({ one, many }) => ({
  school: one(schools, {
    fields: [rules.schoolId],
    references: [schools.id],
  }),
  alerts: many(alerts),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
  student: one(students, {
    fields: [alerts.studentId],
    references: [students.id],
  }),
  event: one(events, {
    fields: [alerts.eventId],
    references: [events.id],
  }),
  rule: one(rules, {
    fields: [alerts.ruleId],
    references: [rules.id],
  }),
  school: one(schools, {
    fields: [alerts.schoolId],
    references: [schools.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  school: one(schools, {
    fields: [reports.schoolId],
    references: [schools.id],
  }),
  scheduledByUser: one(users, {
    fields: [reports.scheduledBy],
    references: [users.id],
  }),
}));

export const webhookLogsRelations = relations(webhookLogs, ({ one }) => ({
  event: one(events, {
    fields: [webhookLogs.eventId],
    references: [events.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSchoolSchema = createInsertSchema(schools).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDeviceSchema = createInsertSchema(devices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
});

export const insertRuleSchema = createInsertSchema(rules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  createdAt: true,
});

export const insertWebhookLogSchema = createInsertSchema(webhookLogs).omit({
  id: true,
  createdAt: true,
});

export const insertStudentIdentificationSchema = createInsertSchema(studentIdentifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClassroomSchema = createInsertSchema(classrooms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type School = typeof schools.$inferSelect;
export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type Student = typeof students.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Device = typeof devices.$inferSelect;
export type InsertDevice = z.infer<typeof insertDeviceSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type Rule = typeof rules.$inferSelect;
export type InsertRule = z.infer<typeof insertRuleSchema>;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type Report = typeof reports.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;
export type WebhookLog = typeof webhookLogs.$inferSelect;
export type InsertWebhookLog = z.infer<typeof insertWebhookLogSchema>;
export type StudentIdentification = typeof studentIdentifications.$inferSelect;
export type InsertStudentIdentification = z.infer<typeof insertStudentIdentificationSchema>;
export type Classroom = typeof classrooms.$inferSelect;
export type InsertClassroom = z.infer<typeof insertClassroomSchema>;
