import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'wouter';
import UserManagement from './UserManagement';
import { TurmaModal } from '@/components/TurmaModal';
import { DeviceModal } from '@/components/DeviceModal';
import { TerminalIntegrationDocs } from '@/components/TerminalIntegrationDocs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { apiRequest } from '@/lib/queryClient';
import { 
  School, 
  Monitor, 
  GraduationCap, 
  MessageSquare, 
  Webhook, 
  Shield, 
  History,
  Save, 
  Plus, 
  Edit, 
  Trash2,
  MapPin,
  Users,
  Settings as SettingsIcon
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import type { User, Device, Student } from '@shared/schema';

const schoolSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
});

const gradeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Nome da série é obrigatório'),
  description: z.string().optional(),
});

const deviceSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  location: z.string().min(1, 'Localização é obrigatória'),
  type: z.enum(['entry', 'exit', 'both']),
  isActive: z.boolean().default(true),
});

const messageTemplatesSchema = z.object({
  entry_message: z.string().min(1, 'Mensagem de entrada obrigatória'),
  exit_message: z.string().min(1, 'Mensagem de saída obrigatória'),
  late_entry_message: z.string().min(1, 'Mensagem de atraso obrigatória'),
  early_exit_message: z.string().min(1, 'Mensagem de saída antecipada obrigatória'),
  absence_alert_message: z.string().min(1, 'Mensagem de ausência obrigatória'),
  send_entry_notifications: z.boolean(),
  send_exit_notifications: z.boolean(),
  send_late_notifications: z.boolean(),
  send_absence_notifications: z.boolean(),
  notification_delay_minutes: z.number().min(0).max(120),
  business_hours_only: z.boolean(),
  weekend_notifications: z.boolean(),
});

const webhookSettingsSchema = z.object({
  n8n_notify_url: z.string().url().optional().or(z.literal('')),
  n8n_report_url: z.string().url().optional().or(z.literal('')),
  webhook_secret: z.string().optional(),
  retry_attempts: z.number().min(1).max(10),
});

const userSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  email: z.string().email('Email inválido'),
  role: z.enum(['admin', 'diretor', 'coordenador', 'professor', 'secretario', 'porteiro', 'funcionario', 'responsavel']),
  phone: z.string().optional(),
  department: z.string().optional(),
  isActive: z.boolean().default(true),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres').optional(),
});

export default function Settings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('units');
  const [isSchoolDialogOpen, setIsSchoolDialogOpen] = useState(false);
  const [isGradeDialogOpen, setIsGradeDialogOpen] = useState(false);
  const [isDeviceDialogOpen, setIsDeviceDialogOpen] = useState(false);
  const [isTurmaDialogOpen, setIsTurmaDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  // Fetch schools/units
  const { data: schools = [] } = useQuery({
    queryKey: ['/api/schools'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/schools');
      return response.json();
    },
  });

  // Fetch devices
  const { data: devices = [] } = useQuery<Device[]>({
    queryKey: ['/api/devices'],
  });

  // Fetch users
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['/api/users'],
  });

  // Fetch turmas/classrooms
  const { data: turmas = [] } = useQuery({
    queryKey: ['/api/classrooms'],
  });

  // Fetch classrooms/turmas
  const classroomsQuery = useQuery({
    queryKey: ['/api/classrooms'],
  });

  // Forms
  const schoolForm = useForm({
    resolver: zodResolver(schoolSchema),
    defaultValues: {
      name: '',
      address: '',
      phone: '',
      email: '',
    },
  });

  const gradeForm = useForm({
    resolver: zodResolver(gradeSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const deviceForm = useForm({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      name: '',
      location: '',
      type: 'both' as const,
      isActive: true,
    },
  });

  const messageForm = useForm({
    resolver: zodResolver(messageTemplatesSchema),
    defaultValues: {
      entry_message: 'Seu filho(a) {NOME} chegou à escola às {HORARIO}.',
      exit_message: 'Seu filho(a) {NOME} saiu da escola às {HORARIO}.',
      late_entry_message: 'Seu filho(a) {NOME} chegou atrasado à escola às {HORARIO}.',
      early_exit_message: 'Seu filho(a) {NOME} saiu da escola antecipadamente às {HORARIO}.',
      absence_alert_message: 'Seu filho(a) {NOME} não compareceu à escola hoje.',
      send_entry_notifications: true,
      send_exit_notifications: true,
      send_late_notifications: true,
      send_absence_notifications: true,
      notification_delay_minutes: 15,
      business_hours_only: true,
      weekend_notifications: false,
    },
  });

  const webhookForm = useForm({
    resolver: zodResolver(webhookSettingsSchema),
    defaultValues: {
      n8n_notify_url: '',
      n8n_report_url: '',
      webhook_secret: '',
      retry_attempts: 3,
    },
  });

  // Mutations
  const createSchoolMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/schools', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/schools'] });
      setIsSchoolDialogOpen(false);
      schoolForm.reset();
      toast({ title: 'Unidade criada com sucesso!' });
    },
  });

  const deleteTurmaMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/classrooms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms'] });
      toast({ title: 'Turma excluída com sucesso!' });
    },
  });

  const createDeviceMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/devices', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      setIsDeviceDialogOpen(false);
      deviceForm.reset();
      setEditingItem(null);
      toast({ title: 'Terminal criado com sucesso!' });
    },
  });

  const updateDeviceMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('PUT', `/api/devices/${editingItem?.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      setIsDeviceDialogOpen(false);
      deviceForm.reset();
      setEditingItem(null);
      toast({ title: 'Terminal atualizado com sucesso!' });
    },
  });

  const deleteDeviceMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const response = await apiRequest('DELETE', `/api/devices/${deviceId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      toast({ title: 'Terminal excluído com sucesso!' });
    },
    onError: () => {
      toast({ title: 'Erro ao excluir terminal', variant: 'destructive' });
    },
  });

  // Sample grades/series data
  const grades = [
    { id: '1ano', name: '1º Ano', description: 'Primeiro ano do ensino fundamental' },
    { id: '2ano', name: '2º Ano', description: 'Segundo ano do ensino fundamental' },
    { id: '3ano', name: '3º Ano', description: 'Terceiro ano do ensino fundamental' },
  ];

  return (
    <div className="flex-1 p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <SettingsIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
            <p className="text-lg text-muted-foreground">
              Gerencie todas as configurações do sistema escolar
            </p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="units" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Unidades
          </TabsTrigger>
          <TabsTrigger value="grades" className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" />
            Séries
          </TabsTrigger>
          <TabsTrigger value="turmas" className="flex items-center gap-2">
            <School className="h-4 w-4" />
            Turmas
          </TabsTrigger>
          <TabsTrigger value="devices" className="flex items-center gap-2">
            <Monitor className="h-4 w-4" />
            Terminais
          </TabsTrigger>
          <TabsTrigger value="integration" className="flex items-center gap-2">
            📚
            Integração
          </TabsTrigger>
          <TabsTrigger value="messages" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Mensagens
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Usuários
          </TabsTrigger>
        </TabsList>

        {/* Unidades Escolares */}
        <TabsContent value="units" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <School className="h-5 w-5" />
                    Unidades Escolares
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Gerencie as unidades escolares do sistema
                  </p>
                </div>
                <Dialog open={isSchoolDialogOpen} onOpenChange={setIsSchoolDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Nova Unidade
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Nova Unidade Escolar</DialogTitle>
                    </DialogHeader>
                    <Form {...schoolForm}>
                      <form onSubmit={schoolForm.handleSubmit((data) => createSchoolMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={schoolForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nome da Escola</FormLabel>
                              <FormControl>
                                <Input placeholder="Ex: Colégio Estadual Prof. Lysímaco F. Costa" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={schoolForm.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Endereço</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Endereço completo da escola" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={schoolForm.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Telefone</FormLabel>
                                <FormControl>
                                  <Input placeholder="(11) 99999-9999" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={schoolForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <Input placeholder="escola@email.com" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="outline" onClick={() => setIsSchoolDialogOpen(false)}>
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={createSchoolMutation.isPending}>
                            {createSchoolMutation.isPending ? 'Criando...' : 'Criar Unidade'}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {schools.map((school: any) => (
                  <div key={school.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{school.name}</h3>
                        <p className="text-sm text-muted-foreground">{school.address}</p>
                        <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                          {school.phone && <span>📞 {school.phone}</span>}
                          {school.email && <span>✉️ {school.email}</span>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {schools.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhuma unidade escolar cadastrada
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Séries/Anos */}
        <TabsContent value="grades" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    Séries/Anos Letivos
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Configure as séries disponíveis na escola
                  </p>
                </div>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Série
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {grades.map((grade) => (
                  <div key={grade.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{grade.name}</h3>
                        <p className="text-sm text-muted-foreground">{grade.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Terminais/Dispositivos */}
        <TabsContent value="devices" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Monitor className="h-5 w-5" />
                    Terminais de Identificação
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Gerencie os terminais biométricos, RFID e QR Code
                  </p>
                </div>
                <Button onClick={() => setIsDeviceDialogOpen(true)} data-testid="button-new-device">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Terminal
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {devices.map((device) => (
                  <div key={device.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Monitor className="h-8 w-8 text-blue-500" />
                        <div>
                          <h3 className="font-semibold">{device.name}</h3>
                          <p className="text-sm text-muted-foreground">{device.location}</p>
                          <div className="flex gap-2 mt-1">
                            <Badge variant={device.status === 'online' ? 'default' : 'secondary'}>
                              {device.status === 'online' ? 'Ativo' : 'Inativo'}
                            </Badge>
                            <Badge variant="outline">
                              Terminal de Acesso
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setEditingItem(device);
                            setIsDeviceDialogOpen(true);
                          }}
                          data-testid={`button-edit-device-${device.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            if (confirm('Tem certeza que deseja excluir este terminal?')) {
                              deleteDeviceMutation.mutate(device.id);
                            }
                          }}
                          data-testid={`button-delete-device-${device.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {devices.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhum terminal cadastrado
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Integração com Terminais */}
        <TabsContent value="integration" className="space-y-6">
          <TerminalIntegrationDocs />
        </TabsContent>

        {/* Mensagens WhatsApp */}
        <TabsContent value="messages" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Portarias WhatsApp via N8N
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Configure as mensagens automáticas via WhatsApp
              </p>
            </CardHeader>
            <CardContent>
              <Form {...messageForm}>
                <div className="space-y-6">
                  <div className="grid gap-4">
                    <FormField
                      control={messageForm.control}
                      name="entry_message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensagem de Entrada</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Ex: Seu filho(a) {NOME} chegou à escola às {HORARIO}."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={messageForm.control}
                      name="exit_message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensagem de Saída</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Ex: Seu filho(a) {NOME} saiu da escola às {HORARIO}."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={messageForm.control}
                      name="late_entry_message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensagem de Atraso</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Ex: Seu filho(a) {NOME} chegou atrasado à escola às {HORARIO}."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={messageForm.control}
                      name="early_exit_message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensagem de Saída Antecipada</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Ex: Seu filho(a) {NOME} saiu da escola antecipadamente às {HORARIO}."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={messageForm.control}
                      name="absence_alert_message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mensagem de Ausência</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Ex: Seu filho(a) {NOME} não compareceu à escola hoje."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-4">
                    <h3 className="text-lg font-semibold">Configurações de Notificação</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={messageForm.control}
                        name="send_entry_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm">Notificar Entradas</FormLabel>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={messageForm.control}
                        name="send_exit_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm">Notificar Saídas</FormLabel>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={messageForm.control}
                        name="send_late_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm">Notificar Atrasos</FormLabel>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={messageForm.control}
                        name="send_absence_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm">Notificar Ausências</FormLabel>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={messageForm.control}
                        name="notification_delay_minutes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Atraso para Notificação (min)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={messageForm.control}
                        name="business_hours_only"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm">Apenas Horário Comercial</FormLabel>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={messageForm.control}
                        name="weekend_notifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-sm">Notificar Fins de Semana</FormLabel>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Webhook N8N</h3>
                    <Form {...webhookForm}>
                      <div className="grid gap-4">
                        <FormField
                          control={webhookForm.control}
                          name="n8n_notify_url"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>URL do Webhook de Notificação</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="https://seu-n8n.com/webhook/notify"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={webhookForm.control}
                          name="webhook_secret"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Secret do Webhook</FormLabel>
                              <FormControl>
                                <Input 
                                  type="password"
                                  placeholder="Secret para validação"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={webhookForm.control}
                          name="retry_attempts"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Tentativas de Reenvio</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="1" 
                                  max="10"
                                  {...field} 
                                  onChange={e => field.onChange(Number(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </Form>
                  </div>

                  <Card className="bg-blue-50 border-blue-200">
                    <CardHeader>
                      <CardTitle className="text-blue-900 text-lg">💡 Como Personalizar suas Mensagens</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-blue-800 mb-4">
                        Você pode usar palavras especiais que serão automaticamente substituídas pelos dados reais. 
                        Por exemplo, se você escrever <strong>{"{NOME}"}</strong> na mensagem, o sistema vai trocar pelo nome do aluno.
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <h4 className="font-semibold text-blue-900">📚 Informações do Aluno</h4>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-100 text-blue-900 px-3 py-1 rounded-full text-sm font-mono">{"{NOME}"}</span>
                              <span className="text-sm">→ Nome do aluno</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-100 text-blue-900 px-3 py-1 rounded-full text-sm font-mono">{"{RA}"}</span>
                              <span className="text-sm">→ Número de matrícula</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-100 text-blue-900 px-3 py-1 rounded-full text-sm font-mono">{"{SERIE}"}</span>
                              <span className="text-sm">→ Ano escolar (ex: 1º Ano)</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-100 text-blue-900 px-3 py-1 rounded-full text-sm font-mono">{"{TURMA}"}</span>
                              <span className="text-sm">→ Turma (ex: 1ºA)</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h4 className="font-semibold text-blue-900">🕐 Data e Hora</h4>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="bg-green-100 text-green-900 px-3 py-1 rounded-full text-sm font-mono">{"{HORARIO}"}</span>
                              <span className="text-sm">→ Hora (ex: 08:30)</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-green-100 text-green-900 px-3 py-1 rounded-full text-sm font-mono">{"{DATA}"}</span>
                              <span className="text-sm">→ Data (ex: 05/09/2025)</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-green-100 text-green-900 px-3 py-1 rounded-full text-sm font-mono">{"{DIA_SEMANA}"}</span>
                              <span className="text-sm">→ Dia (ex: segunda-feira)</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="bg-purple-100 text-purple-900 px-3 py-1 rounded-full text-sm font-mono">{"{ESCOLA}"}</span>
                              <span className="text-sm">→ Nome da escola</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <h5 className="font-semibold text-yellow-900 mb-2">📝 Exemplo Prático:</h5>
                        <p className="text-sm text-yellow-800 mb-2">
                          <strong>Você escreve:</strong> "Olá! Seu filho(a) <span className="bg-blue-100 text-blue-900 px-1 rounded">{"{NOME}"}</span> chegou à escola às <span className="bg-green-100 text-green-900 px-1 rounded">{"{HORARIO}"}</span> em <span className="bg-green-100 text-green-900 px-1 rounded">{"{DATA}"}</span>."
                        </p>
                        <p className="text-sm text-yellow-800">
                          <strong>O responsável recebe:</strong> "Olá! Seu filho(a) <strong>João Silva</strong> chegou à escola às <strong>08:30</strong> em <strong>05/09/2025</strong>."
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Button>
                    <Save className="h-4 w-4 mr-2" />
                    Salvar Configurações de Mensagens
                  </Button>
                </div>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Turmas */}
        <TabsContent value="turmas" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <School className="h-5 w-5" />
                    Gerenciamento de Turmas
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Configure as turmas da escola para organizar os alunos
                  </p>
                </div>
                <Button onClick={() => setIsTurmaDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Turma
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {classroomsQuery.data?.map((turma: any) => (
                  <div key={turma.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <School className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{turma.name}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>📚 {turma.grade}</span>
                          <span>🕐 {turma.shift}</span>
                          <span>👥 {turma.maxStudents} alunos</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingItem(turma);
                          setIsTurmaDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteTurmaMutation.mutate(turma.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Usuários */}
        <TabsContent value="users" className="space-y-6">
          <UserManagement />
        </TabsContent>

        {/* Segurança */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Configurações de Segurança
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Gerencie autenticação, sessões e tokens
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Timeout de Sessão (horas)</Label>
                      <Input type="number" defaultValue="8" min="1" max="24" />
                    </div>
                    <div>
                      <Label>Rotação de Tokens (dias)</Label>
                      <Input type="number" defaultValue="30" min="1" max="365" />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label className="text-base">Autenticação de 2 Fatores</Label>
                        <p className="text-sm text-muted-foreground">Exigir 2FA para administradores</p>
                      </div>
                      <Switch />
                    </div>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <Label className="text-base">Log de Auditoria</Label>
                        <p className="text-sm text-muted-foreground">Registrar todas as ações do sistema</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>
                <Button>
                  <Save className="h-4 w-4 mr-2" />
                  Salvar Configurações
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Auditoria */}
        <TabsContent value="audit" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Logs de Auditoria
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Visualize o histórico de ações no sistema
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center py-8 text-muted-foreground">
                  <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Logs de auditoria aparecerão aqui</p>
                  <p className="text-sm">Configurações de segurança precisam estar ativas</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <TurmaModal
        isOpen={isTurmaDialogOpen}
        onClose={() => {
          setIsTurmaDialogOpen(false);
          setEditingItem(null);
        }}
        editingTurma={editingItem}
        schools={schools}
      />
      <DeviceModal
        isOpen={isDeviceDialogOpen}
        onClose={() => {
          setIsDeviceDialogOpen(false);
          setEditingItem(null);
        }}
        editingDevice={editingItem}
      />
    </div>
  );
}