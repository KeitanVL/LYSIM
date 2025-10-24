import { Request, Response } from 'express';
import { storage } from '../storage';

interface SSEClient {
  id: string;
  response: Response;
  schoolId?: string;
}

class SSEService {
  private clients: Map<string, SSEClient> = new Map();
  
  addClient(req: Request, res: Response, schoolId?: string) {
    const clientId = `${Date.now()}-${Math.random()}`;
    
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });
    
    // Send initial connection event
    res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`);
    
    this.clients.set(clientId, { id: clientId, response: res, schoolId });
    
    // Handle client disconnect
    req.on('close', () => {
      this.clients.delete(clientId);
    });
    
    return clientId;
  }
  
  broadcast(event: any, schoolId?: string) {
    const message = `data: ${JSON.stringify(event)}\n\n`;
    
    this.clients.forEach((client) => {
      if (!schoolId || !client.schoolId || client.schoolId === schoolId) {
        try {
          client.response.write(message);
        } catch (error) {
          // Client disconnected, remove from clients
          this.clients.delete(client.id);
        }
      }
    });
  }
  
  async broadcastNewEvent(eventData: any) {
    try {
      // Get additional event details
      const student = await storage.getStudent(eventData.studentId);
      const device = await storage.getDevice(eventData.deviceId);
      
      const enrichedEvent = {
        ...eventData,
        student: student ? {
          id: student.id,
          name: student.name,
          classroom: student.classroom,
          grade: student.grade
        } : null,
        device: device ? {
          id: device.id,
          name: device.name,
          location: device.location
        } : null,
        relativeTime: this.getRelativeTime(new Date(eventData.timestamp))
      };
      
      this.broadcast({
        type: 'new_event',
        data: enrichedEvent
      }, student?.schoolId);
      
    } catch (error) {
      console.error('Error broadcasting new event:', error);
    }
  }
  
  private getRelativeTime(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'agora';
    if (diffMins === 1) return 'há 1 min';
    if (diffMins < 60) return `há ${diffMins} min`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours === 1) return 'há 1 hora';
    if (diffHours < 24) return `há ${diffHours} horas`;
    
    return date.toLocaleDateString('pt-BR');
  }
}

export const sseService = new SSEService();
