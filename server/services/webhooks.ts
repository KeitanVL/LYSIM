import { storage } from '../storage';
import { randomUUID } from 'crypto';

interface NotificationPayload {
  student: {
    id: string;
    name: string;
    classroom: string;
  };
  guardian: {
    id: string;
    name: string;
    phone: string;
  };
  event: {
    id: string;
    type: string;
    method: string;
    timestamp: string;
  };
  school: {
    id: string;
    name: string;
  };
  delivery_hint: {
    language: string;
    channel: string;
  };
  trace_id: string;
}

class WebhookService {
  private n8nNotifyUrl: string;
  private n8nReportUrl: string;
  
  constructor() {
    this.n8nNotifyUrl = process.env.N8N_NOTIFY_URL || '';
    this.n8nReportUrl = process.env.N8N_REPORT_URL || '';
  }
  
  async sendNotification(eventData: any, retryCount = 0): Promise<boolean> {
    if (!this.n8nNotifyUrl) {
      console.warn('N8N_NOTIFY_URL not configured');
      return false;
    }
    
    const traceId = randomUUID();
    
    try {
      // Get student and guardian data
      const student = await storage.getStudent(eventData.studentId);
      if (!student) {
        throw new Error('Student not found');
      }
      
      const guardian = student.guardianId ? await storage.getUser(student.guardianId) : null;
      if (!guardian || !guardian.phone) {
        console.log(`No guardian or phone found for student ${student.id}`);
        return false;
      }
      
      const school = await storage.getSchool(student.schoolId);
      if (!school) {
        throw new Error('School not found');
      }
      
      const payload: NotificationPayload = {
        student: {
          id: student.id,
          name: student.name,
          classroom: student.classroom
        },
        guardian: {
          id: guardian.id,
          name: `${guardian.firstName || ''} ${guardian.lastName || ''}`.trim(),
          phone: guardian.phone
        },
        event: {
          id: eventData.id,
          type: eventData.type,
          method: eventData.method,
          timestamp: eventData.timestamp
        },
        school: {
          id: school.id,
          name: school.name
        },
        delivery_hint: {
          language: 'pt-BR',
          channel: 'whatsapp'
        },
        trace_id: traceId
      };
      
      // Log webhook attempt
      const webhookLog = await storage.createWebhookLog({
        eventId: eventData.id,
        url: this.n8nNotifyUrl,
        payload: payload,
        attempts: retryCount + 1,
        traceId: traceId
      });
      
      const response = await fetch(this.n8nNotifyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });
      
      if (response.ok) {
        // Update webhook log as successful
        await storage.updateWebhookLog(webhookLog.id, {
          success: true,
          statusCode: response.status,
          deliveredAt: new Date(),
          response: await response.json().catch(() => ({}))
        });
        
        return true;
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (retryCount < 5) {
        // Exponential backoff retry
        const delay = Math.pow(2, retryCount) * 1000;
        setTimeout(() => {
          this.sendNotification(eventData, retryCount + 1);
        }, delay);
      }
      
      console.error(`Webhook notification failed (attempt ${retryCount + 1}):`, errorMessage);
      return false;
    }
  }
  
  async sendReportRequest(reportData: any): Promise<boolean> {
    if (!this.n8nReportUrl) {
      console.warn('N8N_REPORT_URL not configured');
      return false;
    }
    
    try {
      const response = await fetch(this.n8nReportUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData)
      });
      
      return response.ok;
    } catch (error) {
      console.error('Report webhook failed:', error);
      return false;
    }
  }
  
  async handleNotificationConfirmation(payload: {
    event_id: string;
    status: 'sent' | 'failed';
    provider_msg_id?: string;
    error?: string;
  }): Promise<void> {
    try {
      // Update related alert or create audit log
      console.log('Notification confirmation received:', payload);
      
      // This could update an alert's delivery status
      // or create an audit log entry for tracking
    } catch (error) {
      console.error('Error handling notification confirmation:', error);
    }
  }
  
  async syncGuardian(payload: {
    student_id: string;
    phone: string;
    name: string;
  }): Promise<void> {
    try {
      const student = await storage.getStudent(payload.student_id);
      if (!student) {
        throw new Error('Student not found');
      }
      
      // Create or update guardian
      if (student.guardianId) {
        const guardian = await storage.getUser(student.guardianId);
        if (guardian) {
          await storage.upsertUser({
            ...guardian,
            phone: payload.phone,
            firstName: payload.name.split(' ')[0],
            lastName: payload.name.split(' ').slice(1).join(' ')
          });
        }
      } else {
        // Create new guardian and link to student
        const newGuardian = await storage.upsertUser({
          email: null,
          firstName: payload.name.split(' ')[0],
          lastName: payload.name.split(' ').slice(1).join(' ') || null,
          phone: payload.phone,
          role: 'responsavel',
          schoolId: student.schoolId
        });
        
        await storage.updateStudent(student.id, {
          guardianId: newGuardian.id
        });
      }
      
      console.log('Guardian synced successfully:', payload);
    } catch (error) {
      console.error('Error syncing guardian:', error);
    }
  }
}

export const webhookService = new WebhookService();
