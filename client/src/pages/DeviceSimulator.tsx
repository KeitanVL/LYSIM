import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { apiRequest } from '@/lib/queryClient';
import { 
  Smartphone, 
  Fingerprint, 
  CreditCard, 
  QrCode, 
  Send, 
  CheckCircle, 
  XCircle,
  MapPin,
  Activity
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import type { Device, Student, StudentIdentification } from '@shared/schema';

const simulateEventSchema = z.object({
  deviceId: z.string().min(1, 'Dispositivo é obrigatório'),
  studentId: z.string().min(1, 'Aluno é obrigatório'),
  eventType: z.enum(['entry', 'exit']),
  method: z.enum(['biometry', 'rfid', 'qr']),
  confidence: z.number().min(0).max(1).optional().default(1.0),
});

type SimulateEventFormData = z.infer<typeof simulateEventSchema>;

interface SimulationResult {
  success: boolean;
  message: string;
  event?: any;
}

export default function DeviceSimulator() {
  const [simulationResults, setSimulationResults] = useState<SimulationResult[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch devices
  const { data: devices = [] } = useQuery<Device[]>({
    queryKey: ['/api/devices'],
  });

  // Fetch students
  const { data: studentsData } = useQuery<{students: Student[], total: number}>({
    queryKey: ['/api/students'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/students');
      return response.json();
    },
  });

  const students = studentsData?.students || [];

  // Form
  const form = useForm<SimulateEventFormData>({
    resolver: zodResolver(simulateEventSchema),
    defaultValues: {
      eventType: 'entry',
      method: 'rfid',
      confidence: 1.0,
    },
  });

  // Simulate device event mutation
  const simulateEventMutation = useMutation({
    mutationFn: async (data: SimulateEventFormData) => {
      try {
        // First, get student identifications to simulate real device behavior
        const identificationsResponse = await apiRequest('GET', `/api/students/${data.studentId}/identifications`, {});
        const identifications: StudentIdentification[] = await identificationsResponse.json();
        
        // Find the identification for the selected method
        const identification = identifications.find(id => id.type === data.method && id.isActive);
        if (!identification) {
          throw new Error(`Aluno não possui identificação ${data.method} cadastrada`);
        }

        // Get device info
        const device = devices.find(d => d.id === data.deviceId);
        if (!device) {
          throw new Error('Dispositivo não encontrado');
        }

        // Simulate device API call to identify student
        const identifyResponse = await fetch('/api/device/identify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            deviceToken: device.deviceToken,
            identifier: identification.identifier,
            method: data.method,
            confidence: data.confidence
          }),
        });

        if (!identifyResponse.ok) {
          const error = await identifyResponse.json();
          throw new Error(error.message || 'Falha na identificação');
        }

        const identifyResult = await identifyResponse.json();

        // Now create the event
        const eventResponse = await apiRequest('POST', '/api/events', {
          studentId: data.studentId,
          deviceId: data.deviceId,
          type: data.eventType,
          method: data.method,
          confidenceScore: data.confidence,
          traceId: `SIMULATOR_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        });

        const event = await eventResponse.json();

        return {
          success: true,
          message: `${data.eventType === 'entry' ? 'Entrada' : 'Saída'} registrada com sucesso`,
          event,
          identifyResult
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || 'Erro na simulação',
          event: null
        };
      }
    },
    onSuccess: (result) => {
      setSimulationResults(prev => [result, ...prev.slice(0, 9)]);
      
      if (result.success) {
        toast({
          title: "Simulação executada",
          description: result.message,
        });
        
        // Invalidate related queries to update real-time data
        queryClient.invalidateQueries({ queryKey: ['/api/events'] });
        queryClient.invalidateQueries({ queryKey: ['/api/kpis'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats/methods'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stats/hourly'] });
      } else {
        toast({
          title: "Erro na simulação",
          description: result.message,
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = (data: SimulateEventFormData) => {
    simulateEventMutation.mutate(data);
  };

  const selectedStudent = students.find(s => s.id === form.watch('studentId'));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-device-simulator-title">
            Simulador de Dispositivos
          </h1>
          <p className="text-muted-foreground">
            Simule eventos de entrada e saída dos dispositivos/terminais
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Simulation Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5" />
              Configurar Simulação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="deviceId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dispositivo/Terminal</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-device">
                            <SelectValue placeholder="Selecione um dispositivo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {devices.map((device: Device) => (
                            <SelectItem key={device.id} value={device.id}>
                              <div className="flex items-center gap-2">
                                <Badge 
                                  variant={device.status === 'online' ? 'default' : 'secondary'}
                                  className="w-2 h-2 p-0 rounded-full"
                                />
                                <MapPin className="h-4 w-4" />
                                <span>{device.name} - {device.location}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="studentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Aluno</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-student">
                            <SelectValue placeholder="Selecione um aluno" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {students.map((student: Student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.name} - {student.ra} ({student.classroom})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="eventType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo de Evento</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-event-type">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="entry">Entrada</SelectItem>
                            <SelectItem value="exit">Saída</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="method"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Método</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-method">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="biometry">
                              <div className="flex items-center gap-2">
                                <Fingerprint className="h-4 w-4" />
                                Biometria
                              </div>
                            </SelectItem>
                            <SelectItem value="rfid">
                              <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4" />
                                RFID
                              </div>
                            </SelectItem>
                            <SelectItem value="qr">
                              <div className="flex items-center gap-2">
                                <QrCode className="h-4 w-4" />
                                QR Code
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="confidence"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confiança (0.0 - 1.0)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="1"
                          data-testid="input-confidence"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : 1.0)}
                          value={field.value || 1.0}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedStudent && (
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2 text-sm font-medium text-blue-900">
                      <Activity className="h-4 w-4" />
                      Aluno Selecionado
                    </div>
                    <div className="mt-1 text-sm text-blue-700">
                      <p>{selectedStudent.name}</p>
                      <p>RA: {selectedStudent.ra} | Turma: {selectedStudent.classroom}</p>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={simulateEventMutation.isPending}
                  className="w-full"
                  data-testid="button-simulate-event"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {simulateEventMutation.isPending ? 'Simulando...' : 'Simular Evento'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Simulation Results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Resultados da Simulação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {simulationResults.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Smartphone className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p>Nenhuma simulação executada ainda</p>
                </div>
              ) : (
                simulationResults.map((result, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg border ${
                      result.success
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {result.success ? (
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p
                          className={`text-sm font-medium ${
                            result.success ? 'text-green-900' : 'text-red-900'
                          }`}
                        >
                          {result.message}
                        </p>
                        {result.event && (
                          <div className="mt-1 text-xs text-gray-600">
                            <p>ID: {result.event.id}</p>
                            <p>Trace: {result.event.traceId}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}