import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Phone } from 'lucide-react';
import { Line } from 'react-chartjs-2';
import type { Student } from '@shared/schema';

interface StudentDrawerProps {
  student: Student | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function StudentDrawer({ student, isOpen, onOpenChange, trigger }: StudentDrawerProps) {
  const [isTestingMessage, setIsTestingMessage] = useState(false);

  const handleTestMessage = async () => {
    if (!student) return;
    
    setIsTestingMessage(true);
    try {
      // Send test message to guardian
      console.log('Sending test message for student:', student.id);
      // Implementation would call API endpoint
    } catch (error) {
      console.error('Failed to send test message:', error);
    } finally {
      setIsTestingMessage(false);
    }
  };

  // Sample attendance data for the chart
  const attendanceData = {
    labels: Array.from({ length: 30 }, (_, i) => (i + 1).toString()),
    datasets: [
      {
        label: 'Presença',
        data: Array.from({ length: 30 }, () => Math.random() > 0.2 ? 1 : 0),
        borderColor: 'hsl(var(--chart-2))',
        backgroundColor: 'hsl(var(--chart-2) / 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 1,
        ticks: {
          callback: (value: any) => value === 1 ? 'Presente' : 'Ausente',
          color: 'hsl(var(--muted-foreground))',
        },
        grid: {
          color: 'hsl(var(--border))',
        },
      },
      x: {
        ticks: {
          color: 'hsl(var(--muted-foreground))',
        },
        grid: {
          display: false,
        },
      },
    },
  };

  // Sample timeline events
  const timelineEvents = [
    { time: '07:15', action: 'Entrada', location: 'Portaria A', type: 'entry' },
    { time: '12:00', action: 'Saída', location: 'Refeitório', type: 'exit' },
    { time: '13:00', action: 'Entrada', location: 'Refeitório', type: 'entry' },
  ];

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
      
      <SheetContent 
        className="w-96 overflow-y-auto" 
        data-testid="drawer-student-details"
      >
        <SheetHeader>
          <SheetTitle>Detalhes do Aluno</SheetTitle>
        </SheetHeader>
        
        {student && (
          <div className="space-y-6 mt-6">
            {/* Student Info */}
            <div className="text-center">
              <Avatar className="w-24 h-24 mx-auto mb-4">
                <AvatarImage src={student.photoUrl || ''} />
                <AvatarFallback className="text-lg" data-testid="text-student-initials">
                  {student.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <h3 className="text-xl font-semibold" data-testid="text-student-name">
                {student.name}
              </h3>
              <p className="text-muted-foreground" data-testid="text-student-ra">
                RA: {student.ra}
              </p>
            </div>
            
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Série/Turma</label>
                <p className="text-sm" data-testid="text-student-classroom">
                  {student.grade} - {student.classroom}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Responsável</label>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm" data-testid="text-guardian-name">
                      João Silva (Pai)
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center space-x-1">
                      <Phone className="h-3 w-3" />
                      <span data-testid="text-guardian-phone">+55 11 99999-9999</span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleTestMessage}
                    disabled={isTestingMessage}
                    data-testid="button-test-message"
                    className="text-green-600 border-green-600 hover:bg-green-50"
                  >
                    <MessageCircle className="h-3 w-3 mr-1" />
                    {isTestingMessage ? 'Enviando...' : 'Teste'}
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Timeline */}
            <div>
              <h4 className="font-medium mb-3">Timeline do Dia</h4>
              <div className="space-y-2">
                {timelineEvents.map((event, index) => (
                  <div 
                    key={index} 
                    className="flex items-center space-x-3 text-sm"
                    data-testid={`timeline-event-${index}`}
                  >
                    <div 
                      className={`w-2 h-2 rounded-full ${
                        event.type === 'entry' ? 'bg-chart-2' : 'bg-chart-4'
                      }`}
                    />
                    <span className="font-medium">{event.time}</span>
                    <span className="text-muted-foreground">
                      {event.action} - {event.location}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Attendance Chart */}
            <div>
              <h4 className="font-medium mb-3">Presença - Últimos 30 dias</h4>
              <div className="h-32" data-testid="chart-student-attendance">
                <Line data={attendanceData} options={chartOptions} />
              </div>
            </div>
            
            {/* Tags */}
            {student.tags && student.tags.length > 0 && (
              <div>
                <h4 className="font-medium mb-3">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {student.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" data-testid={`badge-tag-${index}`}>
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
