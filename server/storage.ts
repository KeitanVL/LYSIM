import {
  users,
  schools,
  students,
  devices,
  events,
  rules,
  alerts,
  auditLogs,
  reports,
  webhookLogs,
  studentIdentifications,
  type User,
  type UpsertUser,
  type School,
  type InsertSchool,
  type Student,
  type InsertStudent,
  type Device,
  type InsertDevice,
  type Event,
  type InsertEvent,
  type Rule,
  type InsertRule,
  type Alert,
  type InsertAlert,
  type AuditLog,
  type InsertAuditLog,
  type Report,
  type InsertReport,
  type WebhookLog,
  type InsertWebhookLog,
  type StudentIdentification,
  type InsertStudentIdentification,
  classrooms,
  type Classroom,
  type InsertClassroom,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, gte, lte, like, sql, count, asc, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUsers(filters?: any): Promise<User[]>;
  updateUser(id: string, user: Partial<UpsertUser>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  
  // School operations
  getSchools(): Promise<School[]>;
  getSchool(id: string): Promise<School | undefined>;
  createSchool(school: InsertSchool): Promise<School>;
  updateSchool(id: string, school: Partial<InsertSchool>): Promise<School>;
  
  // Student operations
  getStudents(filters?: {
    q?: string;
    grade?: string;
    classroom?: string;
    schoolId?: string;
    guardianId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ students: Student[]; total: number }>;
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student>;
  deleteStudent(id: string): Promise<void>;
  
  // Device operations
  getDevices(schoolId?: string): Promise<Device[]>;
  getDevice(id: string): Promise<Device | undefined>;
  getDeviceByToken(token: string): Promise<Device | undefined>;
  createDevice(device: InsertDevice): Promise<Device>;
  updateDevice(id: string, device: Partial<InsertDevice>): Promise<Device>;
  updateDeviceHeartbeat(id: string): Promise<void>;
  
  // Event operations
  getEvents(filters?: {
    from?: Date;
    to?: Date;
    studentId?: string;
    deviceId?: string;
    type?: string;
    schoolId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ events: Event[]; total: number }>;
  createEvent(event: InsertEvent): Promise<Event>;
  getRecentEvents(schoolId?: string, limit?: number): Promise<Event[]>;
  getEventsForStudents(filters: {
    studentIds: string[];
    from?: Date;
    to?: Date;
  }): Promise<{ events: Event[]; total: number }>;
  
  // Rule operations
  getRules(schoolId?: string): Promise<Rule[]>;
  getRule(id: string): Promise<Rule | undefined>;
  createRule(rule: InsertRule): Promise<Rule>;
  updateRule(id: string, rule: Partial<InsertRule>): Promise<Rule>;
  deleteRule(id: string): Promise<void>;
  
  // Alert operations
  getAlerts(filters?: {
    level?: string;
    from?: Date;
    to?: Date;
    ruleId?: string;
    schoolId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ alerts: Alert[]; total: number }>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: string, alert: Partial<InsertAlert>): Promise<Alert>;
  
  // Audit log operations
  getAuditLogs(filters?: {
    userId?: string;
    action?: string;
    from?: Date;
    to?: Date;
    page?: number;
    pageSize?: number;
  }): Promise<{ logs: AuditLog[]; total: number }>;
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  
  // Report operations
  getReports(schoolId?: string): Promise<Report[]>;
  createReport(report: InsertReport): Promise<Report>;
  
  // Webhook log operations
  createWebhookLog(log: InsertWebhookLog): Promise<WebhookLog>;
  updateWebhookLog(id: string, log: Partial<InsertWebhookLog>): Promise<WebhookLog>;
  
  // Statistics operations
  getMethodStats(schoolId?: string): Promise<Array<{ method: string; count: number; percentage: number }>>;
  getClassroomStats(schoolId?: string): Promise<Array<{ classroom: string; total: number; present: number; percentage: number }>>;
  getHourlyStats(schoolId?: string, date?: Date): Promise<Array<{ hour: string; entries: number; exits: number }>>;
  getAttendanceTrends(schoolId?: string, days?: number): Promise<Array<{ date: string; entries: number; exits: number; unique_students: number }>>;
  
  // Analytics/KPI operations
  getKPIs(schoolId?: string, date?: Date): Promise<{
    presentesNow: number;
    entradasHoje: number;
    saidasHoje: number;
    alertasCriticos: number;
  }>;
  
  getAttendanceStats(schoolId?: string, from?: Date, to?: Date): Promise<any[]>;
  getMethodStats(schoolId?: string, from?: Date, to?: Date): Promise<any[]>;
  getClassroomStats(schoolId?: string, from?: Date, to?: Date): Promise<any[]>;
  
  // Student Identification operations
  getStudentIdentifications(studentId: string): Promise<StudentIdentification[]>;
  getStudentIdentificationByType(studentId: string, type: string): Promise<StudentIdentification | undefined>;
  createStudentIdentification(identification: InsertStudentIdentification): Promise<StudentIdentification>;
  updateStudentIdentification(id: string, identification: Partial<InsertStudentIdentification>): Promise<StudentIdentification>;
  deleteStudentIdentification(id: string): Promise<void>;
  findStudentByIdentifier(identifier: string, type: string): Promise<Student | undefined>;
  
  // Classroom operations
  getClassrooms(schoolId?: string): Promise<Classroom[]>;
  getClassroom(id: string): Promise<Classroom | undefined>;
  createClassroom(classroom: InsertClassroom): Promise<Classroom>;
  updateClassroom(id: string, classroom: Partial<InsertClassroom>): Promise<Classroom>;
  deleteClassroom(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true)).orderBy(asc(users.firstName));
  }

  async getUsers(filters: any = {}): Promise<User[]> {
    let query = db.select().from(users);
    
    const conditions: any[] = [eq(users.isActive, true)];
    
    if (filters.role) {
      conditions.push(eq(users.role, filters.role));
    }
    
    if (filters.schoolId) {
      conditions.push(eq(users.schoolId, filters.schoolId));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(asc(users.firstName));
  }

  async updateUser(id: string, userData: Partial<UpsertUser>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async deleteUser(id: string): Promise<void> {
    await db
      .update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.id, id));
  }
  
  // School operations
  async getSchools(): Promise<School[]> {
    return await db.select().from(schools).where(eq(schools.isActive, true));
  }
  
  async getSchool(id: string): Promise<School | undefined> {
    const [school] = await db.select().from(schools).where(eq(schools.id, id));
    return school;
  }
  
  async createSchool(school: InsertSchool): Promise<School> {
    const [newSchool] = await db.insert(schools).values(school).returning();
    return newSchool;
  }
  
  async updateSchool(id: string, school: Partial<InsertSchool>): Promise<School> {
    const [updatedSchool] = await db
      .update(schools)
      .set({ ...school, updatedAt: new Date() })
      .where(eq(schools.id, id))
      .returning();
    return updatedSchool;
  }
  
  // Student operations
  async getStudents(filters: {
    q?: string;
    grade?: string;
    classroom?: string;
    schoolId?: string;
    guardianId?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<{ students: Student[]; total: number }> {
    const { q, grade, classroom, schoolId, guardianId, page = 1, pageSize = 50 } = filters;
    
    let query = db.select().from(students).where(eq(students.isActive, true));
    let countQuery = db.select({ count: count() }).from(students).where(eq(students.isActive, true));
    
    const conditions = [];
    
    if (q) {
      conditions.push(or(
        like(students.name, `%${q}%`),
        like(students.ra, `%${q}%`)
      ));
    }
    
    if (grade) {
      conditions.push(eq(students.grade, grade));
    }
    
    if (classroom) {
      conditions.push(eq(students.classroom, classroom));
    }
    
    if (schoolId) {
      conditions.push(eq(students.schoolId, schoolId));
    }
    
    if (guardianId) {
      conditions.push(eq(students.guardianId, guardianId));
    }
    
    if (conditions.length > 0) {
      const whereClause = and(...conditions);
      query = query.where(whereClause);
      countQuery = countQuery.where(whereClause);
    }
    
    const [studentsResult, totalResult] = await Promise.all([
      query.limit(pageSize).offset((page - 1) * pageSize).orderBy(students.name),
      countQuery
    ]);
    
    return {
      students: studentsResult,
      total: totalResult[0].count
    };
  }
  
  async getStudent(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }
  
  async createStudent(student: InsertStudent): Promise<Student> {
    const [newStudent] = await db.insert(students).values(student).returning();
    return newStudent;
  }
  
  async updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student> {
    const [updatedStudent] = await db
      .update(students)
      .set({ ...student, updatedAt: new Date() })
      .where(eq(students.id, id))
      .returning();
    return updatedStudent;
  }
  
  async deleteStudent(id: string): Promise<void> {
    await db
      .update(students)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(students.id, id));
  }
  
  // Device operations
  async getDevices(schoolId?: string): Promise<Device[]> {
    let query = db.select().from(devices);
    
    if (schoolId) {
      query = query.where(eq(devices.schoolId, schoolId));
    }
    
    return await query.orderBy(devices.name);
  }
  
  async getDevice(id: string): Promise<Device | undefined> {
    const [device] = await db.select().from(devices).where(eq(devices.id, id));
    return device;
  }
  
  async getDeviceByToken(token: string): Promise<Device | undefined> {
    const [device] = await db.select().from(devices).where(eq(devices.deviceToken, token));
    return device;
  }
  
  async createDevice(device: InsertDevice): Promise<Device> {
    const deviceData = {
      ...device,
      deviceToken: randomUUID(),
      deviceSecret: randomUUID(),
    };
    
    const [newDevice] = await db.insert(devices).values(deviceData).returning();
    return newDevice;
  }
  
  async updateDevice(id: string, device: Partial<InsertDevice>): Promise<Device> {
    const [updatedDevice] = await db
      .update(devices)
      .set({ ...device, updatedAt: new Date() })
      .where(eq(devices.id, id))
      .returning();
    return updatedDevice;
  }
  
  async updateDeviceHeartbeat(id: string): Promise<void> {
    await db
      .update(devices)
      .set({ 
        status: 'online',
        lastSeenAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(devices.id, id));
  }
  
  // Event operations
  async getEvents(filters: {
    from?: Date;
    to?: Date;
    studentId?: string;
    deviceId?: string;
    type?: string;
    schoolId?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<{ events: Event[]; total: number }> {
    const { from, to, studentId, deviceId, type, schoolId, page = 1, pageSize = 50 } = filters;
    
    let query = db.select().from(events);
    let countQuery = db.select({ count: count() }).from(events);
    
    const conditions = [];
    
    if (from) {
      conditions.push(gte(events.timestamp, from));
    }
    
    if (to) {
      conditions.push(lte(events.timestamp, to));
    }
    
    if (studentId) {
      conditions.push(eq(events.studentId, studentId));
    }
    
    if (deviceId) {
      conditions.push(eq(events.deviceId, deviceId));
    }
    
    if (type) {
      conditions.push(eq(events.type, type as any));
    }
    
    if (schoolId) {
      // Join with students to filter by school
      query = query.innerJoin(students, eq(events.studentId, students.id))
        .where(eq(students.schoolId, schoolId));
      countQuery = countQuery.innerJoin(students, eq(events.studentId, students.id))
        .where(eq(students.schoolId, schoolId));
    }
    
    if (conditions.length > 0 && !schoolId) {
      const whereClause = and(...conditions);
      query = query.where(whereClause);
      countQuery = countQuery.where(whereClause);
    } else if (conditions.length > 0 && schoolId) {
      conditions.push(eq(students.schoolId, schoolId));
      const whereClause = and(...conditions);
      query = query.where(whereClause);
      countQuery = countQuery.where(whereClause);
    }
    
    const [eventsResult, totalResult] = await Promise.all([
      query.limit(pageSize).offset((page - 1) * pageSize).orderBy(desc(events.timestamp)),
      countQuery
    ]);
    
    return {
      events: eventsResult.map(item => schoolId ? item.events : item) as Event[],
      total: totalResult[0].count
    };
  }
  
  async createEvent(event: InsertEvent): Promise<Event> {
    const eventData = {
      ...event,
      traceId: randomUUID(),
    };
    
    const [newEvent] = await db.insert(events).values(eventData).returning();
    return newEvent;
  }
  
  async getRecentEvents(schoolId?: string, limit = 20): Promise<Event[]> {
    let query = db.select().from(events);
    
    if (schoolId) {
      query = query.innerJoin(students, eq(events.studentId, students.id))
        .where(eq(students.schoolId, schoolId));
    }
    
    const result = await query.limit(limit).orderBy(desc(events.timestamp));
    
    return result.map(item => schoolId ? item.events : item) as Event[];
  }
  
  async getEventsForStudents(filters: {
    studentIds: string[];
    from?: Date;
    to?: Date;
  }): Promise<{ events: Event[]; total: number }> {
    const { studentIds, from, to } = filters;
    
    let query = db.select().from(events);
    let countQuery = db.select({ count: count() }).from(events);
    
    const conditions = [inArray(events.studentId, studentIds)];
    
    if (from) {
      conditions.push(gte(events.timestamp, from));
    }
    
    if (to) {
      conditions.push(lte(events.timestamp, to));
    }
    
    const whereClause = and(...conditions);
    query = query.where(whereClause);
    countQuery = countQuery.where(whereClause);
    
    const [eventsResult, totalResult] = await Promise.all([
      query.orderBy(desc(events.timestamp)).limit(1000),
      countQuery
    ]);
    
    return {
      events: eventsResult,
      total: totalResult[0]?.count || 0
    };
  }
  
  // Rule operations
  async getRules(schoolId?: string): Promise<Rule[]> {
    let query = db.select().from(rules).where(eq(rules.isActive, true));
    
    if (schoolId) {
      query = query.where(and(eq(rules.isActive, true), eq(rules.schoolId, schoolId)));
    }
    
    return await query.orderBy(rules.name);
  }
  
  async getRule(id: string): Promise<Rule | undefined> {
    const [rule] = await db.select().from(rules).where(eq(rules.id, id));
    return rule;
  }
  
  async createRule(rule: InsertRule): Promise<Rule> {
    const [newRule] = await db.insert(rules).values(rule).returning();
    return newRule;
  }
  
  async updateRule(id: string, rule: Partial<InsertRule>): Promise<Rule> {
    const [updatedRule] = await db
      .update(rules)
      .set({ ...rule, updatedAt: new Date() })
      .where(eq(rules.id, id))
      .returning();
    return updatedRule;
  }
  
  async deleteRule(id: string): Promise<void> {
    await db.update(rules).set({ isActive: false }).where(eq(rules.id, id));
  }
  
  // Alert operations
  async getAlerts(filters: {
    level?: string;
    from?: Date;
    to?: Date;
    ruleId?: string;
    schoolId?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<{ alerts: Alert[]; total: number }> {
    const { level, from, to, ruleId, schoolId, page = 1, pageSize = 50 } = filters;
    
    let query = db.select().from(alerts);
    let countQuery = db.select({ count: count() }).from(alerts);
    
    const conditions = [];
    
    if (level) {
      conditions.push(eq(alerts.level, level as any));
    }
    
    if (from) {
      conditions.push(gte(alerts.createdAt, from));
    }
    
    if (to) {
      conditions.push(lte(alerts.createdAt, to));
    }
    
    if (ruleId) {
      conditions.push(eq(alerts.ruleId, ruleId));
    }
    
    if (schoolId) {
      conditions.push(eq(alerts.schoolId, schoolId));
    }
    
    if (conditions.length > 0) {
      const whereClause = and(...conditions);
      query = query.where(whereClause);
      countQuery = countQuery.where(whereClause);
    }
    
    const [alertsResult, totalResult] = await Promise.all([
      query.limit(pageSize).offset((page - 1) * pageSize).orderBy(desc(alerts.createdAt)),
      countQuery
    ]);
    
    return {
      alerts: alertsResult,
      total: totalResult[0].count
    };
  }
  
  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [newAlert] = await db.insert(alerts).values(alert).returning();
    return newAlert;
  }
  
  async updateAlert(id: string, alert: Partial<InsertAlert>): Promise<Alert> {
    const [updatedAlert] = await db
      .update(alerts)
      .set(alert)
      .where(eq(alerts.id, id))
      .returning();
    return updatedAlert;
  }
  
  // Audit log operations
  async getAuditLogs(filters: {
    userId?: string;
    action?: string;
    from?: Date;
    to?: Date;
    page?: number;
    pageSize?: number;
  } = {}): Promise<{ logs: AuditLog[]; total: number }> {
    const { userId, action, from, to, page = 1, pageSize = 50 } = filters;
    
    let query = db.select().from(auditLogs);
    let countQuery = db.select({ count: count() }).from(auditLogs);
    
    const conditions = [];
    
    if (userId) {
      conditions.push(eq(auditLogs.userId, userId));
    }
    
    if (action) {
      conditions.push(like(auditLogs.action, `%${action}%`));
    }
    
    if (from) {
      conditions.push(gte(auditLogs.createdAt, from));
    }
    
    if (to) {
      conditions.push(lte(auditLogs.createdAt, to));
    }
    
    if (conditions.length > 0) {
      const whereClause = and(...conditions);
      query = query.where(whereClause);
      countQuery = countQuery.where(whereClause);
    }
    
    const [logsResult, totalResult] = await Promise.all([
      query.limit(pageSize).offset((page - 1) * pageSize).orderBy(desc(auditLogs.createdAt)),
      countQuery
    ]);
    
    return {
      logs: logsResult,
      total: totalResult[0].count
    };
  }
  
  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [newLog] = await db.insert(auditLogs).values(log).returning();
    return newLog;
  }
  
  // Report operations
  async getReports(schoolId?: string): Promise<Report[]> {
    let query = db.select().from(reports);
    
    if (schoolId) {
      query = query.where(eq(reports.schoolId, schoolId));
    }
    
    return await query.orderBy(desc(reports.createdAt));
  }
  
  async createReport(report: InsertReport): Promise<Report> {
    const [newReport] = await db.insert(reports).values(report).returning();
    return newReport;
  }
  
  // Webhook log operations
  async createWebhookLog(log: InsertWebhookLog): Promise<WebhookLog> {
    const [newLog] = await db.insert(webhookLogs).values(log).returning();
    return newLog;
  }
  
  async updateWebhookLog(id: string, log: Partial<InsertWebhookLog>): Promise<WebhookLog> {
    const [updatedLog] = await db
      .update(webhookLogs)
      .set(log)
      .where(eq(webhookLogs.id, id))
      .returning();
    return updatedLog;
  }
  
  // Analytics/KPI operations
  async getKPIs(schoolId?: string, date = new Date()): Promise<{
    presentesNow: number;
    entradasHoje: number;
    saidasHoje: number;
    alertasCriticos: number;
  }> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    
    // Get entries and exits for today
    const entriesQuery = db.select({ count: count() })
      .from(events)
      .where(and(
        eq(events.type, 'entry'),
        gte(events.timestamp, startOfDay),
        lte(events.timestamp, endOfDay),
        eq(events.accepted, true)
      ));
      
    const exitsQuery = db.select({ count: count() })
      .from(events)
      .where(and(
        eq(events.type, 'exit'),
        gte(events.timestamp, startOfDay),
        lte(events.timestamp, endOfDay),
        eq(events.accepted, true)
      ));
    
    // Get critical alerts
    const alertsQuery = db.select({ count: count() })
      .from(alerts)
      .where(and(
        eq(alerts.level, 'critical'),
        eq(alerts.isAnalyzed, false)
      ));
    
    if (schoolId) {
      entriesQuery.innerJoin(students, eq(events.studentId, students.id))
        .where(and(
          eq(students.schoolId, schoolId),
          eq(events.type, 'entry'),
          gte(events.timestamp, startOfDay),
          lte(events.timestamp, endOfDay),
          eq(events.accepted, true)
        ));
        
      exitsQuery.innerJoin(students, eq(events.studentId, students.id))
        .where(and(
          eq(students.schoolId, schoolId),
          eq(events.type, 'exit'),
          gte(events.timestamp, startOfDay),
          lte(events.timestamp, endOfDay),
          eq(events.accepted, true)
        ));
        
      alertsQuery.where(and(
        eq(alerts.schoolId, schoolId),
        eq(alerts.level, 'critical'),
        eq(alerts.isAnalyzed, false)
      ));
    }
    
    const [entriesResult, exitsResult, alertsResult] = await Promise.all([
      entriesQuery,
      exitsQuery,
      alertsQuery
    ]);
    
    const entradas = entriesResult[0].count;
    const saidas = exitsResult[0].count;
    const presentes = entradas - saidas; // Simplified calculation
    
    return {
      presentesNow: Math.max(0, presentes),
      entradasHoje: entradas,
      saidasHoje: saidas,
      alertasCriticos: alertsResult[0].count
    };
  }
  
  async getAttendanceStats(schoolId?: string, from?: Date, to?: Date): Promise<any[]> {
    // Implementation for attendance statistics over time
    return [];
  }
  
  async getMethodStats(schoolId?: string): Promise<Array<{ method: string; count: number; percentage: number }>> {
    // Get stats from student identifications instead of events for more accurate data
    let query = db.select({
      method: studentIdentifications.type,
      count: count()
    })
    .from(studentIdentifications)
    .where(eq(studentIdentifications.isActive, true))
    .groupBy(studentIdentifications.type);

    if (schoolId) {
      query = query
        .leftJoin(students, eq(studentIdentifications.studentId, students.id))
        .where(and(
          eq(studentIdentifications.isActive, true),
          eq(students.schoolId, schoolId)
        ));
    }
    
    const results = await query;
    const totalCount = results.reduce((sum, item) => sum + Number(item.count), 0);
    
    return results.map(item => ({
      method: item.method,
      count: Number(item.count),
      percentage: totalCount > 0 ? Math.round((Number(item.count) / totalCount) * 100) : 0
    }));
  }
  
  async getClassroomStats(schoolId?: string): Promise<Array<{ classroom: string; total: number; present: number; percentage: number }>> {
    const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const endDate = new Date();
    
    let query = db.select({
      classroom: students.classroom,
      grade: students.grade,
      total: count(),
    })
    .from(events)
    .innerJoin(students, eq(events.studentId, students.id))
    .where(and(
      gte(events.timestamp, startDate),
      lte(events.timestamp, endDate),
      eq(events.accepted, true),
      eq(events.type, 'entry')
    ))
    .groupBy(students.classroom, students.grade)
    .orderBy(desc(count()));
    
    if (schoolId) {
      query = query.where(and(
        eq(students.schoolId, schoolId),
        gte(events.timestamp, startDate),
        lte(events.timestamp, endDate),
        eq(events.accepted, true),
        eq(events.type, 'entry')
      ));
    }
    
    const results = await query;
    
    return results.map(item => {
      const totalStudents = 30; // Assumindo 30 alunos por turma
      const presentCount = Number(item.total);
      return {
        classroom: `${item.grade}${item.classroom}`,
        total: totalStudents,
        present: presentCount,
        percentage: Math.round((presentCount / totalStudents) * 100)
      };
    });
  }
  
  async getHourlyStats(schoolId?: string, date?: Date): Promise<Array<{ hour: string; entries: number; exits: number }>> {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    let query = db.select({
      hour: sql<string>`to_char(date_trunc('hour', ${events.timestamp}), 'HH24:MI')`,
      type: events.type,
      count: count()
    })
    .from(events)
    .where(and(
      gte(events.timestamp, startOfDay),
      lte(events.timestamp, endOfDay),
      eq(events.accepted, true)
    ))
    .groupBy(sql`date_trunc('hour', ${events.timestamp})`, events.type)
    .orderBy(sql`date_trunc('hour', ${events.timestamp})`);
    
    if (schoolId) {
      query = query.innerJoin(students, eq(events.studentId, students.id))
        .where(and(
          eq(students.schoolId, schoolId),
          gte(events.timestamp, startOfDay),
          lte(events.timestamp, endOfDay),
          eq(events.accepted, true)
        ));
    }
    
    const results = await query;
    
    // Group by hour and aggregate entry/exit counts
    const hourlyData = new Map<string, { entries: number; exits: number }>();
    
    results.forEach(item => {
      const hour = item.hour;
      if (!hourlyData.has(hour)) {
        hourlyData.set(hour, { entries: 0, exits: 0 });
      }
      
      const data = hourlyData.get(hour)!;
      if (item.type === 'entry') {
        data.entries += Number(item.count);
      } else {
        data.exits += Number(item.count);
      }
    });
    
    // Convert to array and fill missing hours
    const hours = Array.from({ length: 24 }, (_, i) => {
      const hour = i.toString().padStart(2, '0') + ':00';
      const data = hourlyData.get(hour) || { entries: 0, exits: 0 };
      return {
        hour,
        entries: data.entries,
        exits: data.exits
      };
    });
    
    return hours;
  }
  
  async getAttendanceTrends(schoolId?: string, days: number = 7): Promise<Array<{ date: string; entries: number; exits: number; unique_students: number }>> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);
    
    let query = db.select({
      date: sql<string>`to_char(date_trunc('day', ${events.timestamp}), 'YYYY-MM-DD')`,
      type: events.type,
      count: count(),
      unique_students: sql<number>`count(distinct ${events.studentId})`
    })
    .from(events)
    .where(and(
      gte(events.timestamp, startDate),
      lte(events.timestamp, endDate),
      eq(events.accepted, true)
    ))
    .groupBy(sql`date_trunc('day', ${events.timestamp})`, events.type)
    .orderBy(sql`date_trunc('day', ${events.timestamp})`);
    
    if (schoolId) {
      query = query.innerJoin(students, eq(events.studentId, students.id))
        .where(and(
          eq(students.schoolId, schoolId),
          gte(events.timestamp, startDate),
          lte(events.timestamp, endDate),
          eq(events.accepted, true)
        ));
    }
    
    const results = await query;
    
    // Group by date and aggregate data
    const dailyData = new Map<string, { entries: number; exits: number; unique_students: number }>();
    
    results.forEach(item => {
      const date = item.date;
      if (!dailyData.has(date)) {
        dailyData.set(date, { entries: 0, exits: 0, unique_students: 0 });
      }
      
      const data = dailyData.get(date)!;
      if (item.type === 'entry') {
        data.entries += Number(item.count);
        data.unique_students = Math.max(data.unique_students, Number(item.unique_students));
      } else {
        data.exits += Number(item.count);
      }
    });
    
    // Convert to array and fill missing dates
    const trends = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      const data = dailyData.get(dateStr) || { entries: 0, exits: 0, unique_students: 0 };
      trends.push({
        date: dateStr,
        entries: data.entries,
        exits: data.exits,
        unique_students: data.unique_students
      });
    }
    
    return trends;
  }

  // Student Identification operations
  async getStudentIdentifications(studentId: string): Promise<StudentIdentification[]> {
    return await db
      .select()
      .from(studentIdentifications)
      .where(eq(studentIdentifications.studentId, studentId))
      .orderBy(desc(studentIdentifications.createdAt));
  }

  async getStudentIdentificationByType(studentId: string, type: string): Promise<StudentIdentification | undefined> {
    const [identification] = await db
      .select()
      .from(studentIdentifications)
      .where(and(
        eq(studentIdentifications.studentId, studentId),
        eq(studentIdentifications.type, type),
        eq(studentIdentifications.isActive, true)
      ))
      .limit(1);
    return identification;
  }

  async createStudentIdentification(identification: InsertStudentIdentification): Promise<StudentIdentification> {
    const [created] = await db
      .insert(studentIdentifications)
      .values(identification)
      .returning();
    return created;
  }

  async updateStudentIdentification(id: string, identification: Partial<InsertStudentIdentification>): Promise<StudentIdentification> {
    const [updated] = await db
      .update(studentIdentifications)
      .set({ ...identification, updatedAt: new Date() })
      .where(eq(studentIdentifications.id, id))
      .returning();
    return updated;
  }

  async deleteStudentIdentification(id: string): Promise<void> {
    await db
      .delete(studentIdentifications)
      .where(eq(studentIdentifications.id, id));
  }

  async findStudentByIdentifier(identifier: string, type: string): Promise<Student | undefined> {
    const [result] = await db
      .select({ student: students })
      .from(studentIdentifications)
      .innerJoin(students, eq(studentIdentifications.studentId, students.id))
      .where(and(
        eq(studentIdentifications.identifier, identifier),
        eq(studentIdentifications.type, type),
        eq(studentIdentifications.isActive, true),
        eq(students.isActive, true)
      ))
      .limit(1);
    
    return result?.student;
  }

  // Classroom operations
  async getClassrooms(schoolId?: string): Promise<Classroom[]> {
    const query = db.select().from(classrooms);
    
    if (schoolId) {
      return await query.where(and(
        eq(classrooms.schoolId, schoolId),
        eq(classrooms.isActive, true)
      )).orderBy(asc(classrooms.grade), asc(classrooms.name));
    }
    
    return await query.where(eq(classrooms.isActive, true))
      .orderBy(asc(classrooms.grade), asc(classrooms.name));
  }

  async getClassroom(id: string): Promise<Classroom | undefined> {
    const [classroom] = await db
      .select()
      .from(classrooms)
      .where(eq(classrooms.id, id));
    return classroom;
  }

  async createClassroom(classroom: InsertClassroom): Promise<Classroom> {
    const [created] = await db
      .insert(classrooms)
      .values(classroom)
      .returning();
    return created;
  }

  async updateClassroom(id: string, classroom: Partial<InsertClassroom>): Promise<Classroom> {
    const [updated] = await db
      .update(classrooms)
      .set({ ...classroom, updatedAt: new Date() })
      .where(eq(classrooms.id, id))
      .returning();
    return updated;
  }

  async deleteClassroom(id: string): Promise<void> {
    await db
      .update(classrooms)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(classrooms.id, id));
  }
}

export const storage = new DatabaseStorage();
