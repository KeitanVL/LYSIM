import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { z } from 'zod';

const deviceSchema = z.object({
  name: z.string().min(1, 'Nome do terminal é obrigatório'),
  location: z.string().min(1, 'Localização é obrigatória'),
  deviceType: z.enum(['biometric', 'rfid', 'qr_code', 'hybrid']),
  accessType: z.enum(['entry', 'exit', 'both']),
  isActive: z.boolean(),
  // Configurações de biometria
  biometricThreshold: z.number().min(0.1).max(1.0).optional(),
  biometricTemplateFormat: z.enum(['ISO', 'ANSI', 'Proprietary']).optional(),
  maxBiometricEnrollments: z.number().min(1).max(10).optional(),
  // Configurações de RFID
  rfidFrequency: z.enum(['125kHz', '13.56MHz', '860-960MHz']).optional(),
  rfidProtocol: z.enum(['EM4100', 'ISO14443A', 'ISO14443B', 'ISO15693', 'EPC']).optional(),
  rfidReadDistance: z.number().min(1).max(100).optional(),
  // Configurações de rede
  networkIP: z.string().optional(),
  networkPort: z.number().min(1).max(65535).optional(),
  useSSL: z.boolean().optional(),
  // Configurações gerais
  autoReboot: z.boolean(),
  rebootTime: z.string().optional(),
  maxFailedAttempts: z.number().min(1).max(10),
  lockoutDuration: z.number().min(60).max(3600),
});

type DeviceFormData = z.infer<typeof deviceSchema>;

interface DeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingDevice?: any;
}

export function DeviceModal({ isOpen, onClose, editingDevice }: DeviceModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('basic');

  const form = useForm<DeviceFormData>({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      name: '',
      location: '',
      deviceType: 'hybrid',
      accessType: 'both',
      isActive: true,
      // Biometric defaults
      biometricThreshold: 0.7,
      biometricTemplateFormat: 'ISO',
      maxBiometricEnrollments: 5,
      // RFID defaults
      rfidFrequency: '13.56MHz',
      rfidProtocol: 'ISO14443A',
      rfidReadDistance: 10,
      // Network defaults
      networkIP: '',
      networkPort: 8080,
      useSSL: true,
      // General defaults
      autoReboot: false,
      rebootTime: '02:00',
      maxFailedAttempts: 3,
      lockoutDuration: 300,
    },
  });

  useEffect(() => {
    if (editingDevice) {
      const biometricConfig = editingDevice.biometricConfig || {};
      const rfidConfig = editingDevice.rfidConfig || {};
      const networkConfig = editingDevice.networkConfig || {};
      
      form.reset({
        name: editingDevice.name || '',
        location: editingDevice.location || '',
        deviceType: editingDevice.deviceType || 'hybrid',
        accessType: editingDevice.accessType || 'both',
        isActive: editingDevice.isActive ?? true,
        // Biometric config
        biometricThreshold: biometricConfig.threshold || 0.7,
        biometricTemplateFormat: biometricConfig.template_format || 'ISO',
        maxBiometricEnrollments: biometricConfig.max_enrollments || 5,
        // RFID config
        rfidFrequency: rfidConfig.frequency || '13.56MHz',
        rfidProtocol: rfidConfig.protocol || 'ISO14443A',
        rfidReadDistance: rfidConfig.read_distance || 10,
        // Network config
        networkIP: networkConfig.ip || '',
        networkPort: networkConfig.port || 8080,
        useSSL: networkConfig.ssl ?? true,
        // General config
        autoReboot: editingDevice.autoReboot ?? false,
        rebootTime: editingDevice.rebootTime || '02:00',
        maxFailedAttempts: editingDevice.maxFailedAttempts || 3,
        lockoutDuration: editingDevice.lockoutDuration || 300,
      });
    } else {
      form.reset({
        name: '',
        location: '',
        deviceType: 'hybrid',
        accessType: 'both',
        isActive: true,
        biometricThreshold: 0.7,
        biometricTemplateFormat: 'ISO',
        maxBiometricEnrollments: 5,
        rfidFrequency: '13.56MHz',
        rfidProtocol: 'ISO14443A',
        rfidReadDistance: 10,
        networkIP: '',
        networkPort: 8080,
        useSSL: true,
        autoReboot: false,
        rebootTime: '02:00',
        maxFailedAttempts: 3,
        lockoutDuration: 300,
      });
    }
  }, [editingDevice, form]);

  const createDeviceMutation = useMutation({
    mutationFn: async (data: DeviceFormData) => {
      // Organizar dados para o backend
      const deviceData = {
        name: data.name,
        location: data.location,
        deviceType: data.deviceType,
        accessType: data.accessType,
        isActive: data.isActive,
        biometricConfig: {
          threshold: data.biometricThreshold,
          template_format: data.biometricTemplateFormat,
          max_enrollments: data.maxBiometricEnrollments,
        },
        rfidConfig: {
          frequency: data.rfidFrequency,
          protocol: data.rfidProtocol,
          read_distance: data.rfidReadDistance,
        },
        networkConfig: {
          ip: data.networkIP,
          port: data.networkPort,
          ssl: data.useSSL,
        },
        autoReboot: data.autoReboot,
        rebootTime: data.rebootTime,
        maxFailedAttempts: data.maxFailedAttempts,
        lockoutDuration: data.lockoutDuration,
      };
      
      const response = await apiRequest('POST', '/api/devices', deviceData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      toast({ title: 'Terminal criado com sucesso!' });
      onClose();
    },
    onError: () => {
      toast({ title: 'Erro ao criar terminal', variant: 'destructive' });
    },
  });

  const updateDeviceMutation = useMutation({
    mutationFn: async (data: DeviceFormData) => {
      const deviceData = {
        name: data.name,
        location: data.location,
        deviceType: data.deviceType,
        accessType: data.accessType,
        isActive: data.isActive,
        biometricConfig: {
          threshold: data.biometricThreshold,
          template_format: data.biometricTemplateFormat,
          max_enrollments: data.maxBiometricEnrollments,
        },
        rfidConfig: {
          frequency: data.rfidFrequency,
          protocol: data.rfidProtocol,
          read_distance: data.rfidReadDistance,
        },
        networkConfig: {
          ip: data.networkIP,
          port: data.networkPort,
          ssl: data.useSSL,
        },
        autoReboot: data.autoReboot,
        rebootTime: data.rebootTime,
        maxFailedAttempts: data.maxFailedAttempts,
        lockoutDuration: data.lockoutDuration,
      };
      
      const response = await apiRequest('PUT', `/api/devices/${editingDevice.id}`, deviceData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      toast({ title: 'Terminal atualizado com sucesso!' });
      onClose();
    },
    onError: () => {
      toast({ title: 'Erro ao atualizar terminal', variant: 'destructive' });
    },
  });

  const onSubmit = (data: DeviceFormData) => {
    if (editingDevice) {
      updateDeviceMutation.mutate(data);
    } else {
      createDeviceMutation.mutate(data);
    }
  };

  const handleClose = () => {
    form.reset();
    setActiveTab('basic');
    onClose();
  };

  const deviceType = form.watch('deviceType');

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {editingDevice ? '✏️ Editar Terminal' : '➕ Novo Terminal'}
          </DialogTitle>
          <DialogDescription>
            {editingDevice 
              ? 'Configure as definições avançadas do terminal de identificação' 
              : 'Configure um novo terminal de identificação com todas as opções necessárias'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">🔧 Básico</TabsTrigger>
              <TabsTrigger value="biometric">👆 Biometria</TabsTrigger>
              <TabsTrigger value="rfid">📡 RFID</TabsTrigger>
              <TabsTrigger value="advanced">⚙️ Avançado</TabsTrigger>
            </TabsList>

            {/* Aba Básica */}
            <TabsContent value="basic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Informações Básicas</CardTitle>
                  <CardDescription>Configurações fundamentais do terminal</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Nome do Terminal *</Label>
                      <Input
                        id="name"
                        placeholder="Ex: Terminal Biblioteca"
                        {...form.register('name')}
                        data-testid="input-device-name"
                      />
                      {form.formState.errors.name && (
                        <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="location">Localização *</Label>
                      <Input
                        id="location"
                        placeholder="Ex: Biblioteca Central"
                        {...form.register('location')}
                        data-testid="input-device-location"
                      />
                      {form.formState.errors.location && (
                        <p className="text-sm text-red-500">{form.formState.errors.location.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="deviceType">Tipo de Terminal *</Label>
                      <Select 
                        value={form.watch('deviceType')} 
                        onValueChange={(value) => form.setValue('deviceType', value as any)}
                      >
                        <SelectTrigger data-testid="select-device-type">
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="biometric">👆 Biométrico</SelectItem>
                          <SelectItem value="rfid">📡 RFID</SelectItem>
                          <SelectItem value="qr_code">📱 QR Code</SelectItem>
                          <SelectItem value="hybrid">🔄 Híbrido (Todos)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="accessType">Controle de Acesso *</Label>
                      <Select 
                        value={form.watch('accessType')} 
                        onValueChange={(value) => form.setValue('accessType', value as any)}
                      >
                        <SelectTrigger data-testid="select-access-type">
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="entry">🔓 Apenas Entrada</SelectItem>
                          <SelectItem value="exit">🔒 Apenas Saída</SelectItem>
                          <SelectItem value="both">🔄 Entrada e Saída</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <Label className="text-base">Terminal Ativo</Label>
                      <p className="text-sm text-muted-foreground">
                        Terminal habilitado para receber eventos
                      </p>
                    </div>
                    <Switch
                      checked={form.watch('isActive')}
                      onCheckedChange={(checked) => form.setValue('isActive', checked)}
                      data-testid="switch-device-active"
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Aba Biometria */}
            <TabsContent value="biometric" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    👆 Configurações de Biometria
                    {(deviceType === 'biometric' || deviceType === 'hybrid') && (
                      <Badge variant="secondary">Ativo</Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Configure os parâmetros do leitor biométrico
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="biometricThreshold">Limiar de Precisão</Label>
                      <Input
                        id="biometricThreshold"
                        type="number"
                        step="0.01"
                        min="0.1"
                        max="1.0"
                        placeholder="0.7"
                        {...form.register('biometricThreshold', { valueAsNumber: true })}
                      />
                      <p className="text-xs text-muted-foreground">
                        Sensibilidade: 0.1 (baixa) a 1.0 (alta)
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="maxBiometricEnrollments">Máx. Cadastros por Pessoa</Label>
                      <Input
                        id="maxBiometricEnrollments"
                        type="number"
                        min="1"
                        max="10"
                        placeholder="5"
                        {...form.register('maxBiometricEnrollments', { valueAsNumber: true })}
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Formato do Template</Label>
                    <Select 
                      value={form.watch('biometricTemplateFormat')} 
                      onValueChange={(value) => form.setValue('biometricTemplateFormat', value as any)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o formato" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ISO">ISO 19794-2 (Padrão)</SelectItem>
                        <SelectItem value="ANSI">ANSI 378 (EUA)</SelectItem>
                        <SelectItem value="Proprietary">Proprietário</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Aba RFID */}
            <TabsContent value="rfid" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    📡 Configurações de RFID
                    {(deviceType === 'rfid' || deviceType === 'hybrid') && (
                      <Badge variant="secondary">Ativo</Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Configure o leitor de cartões RFID
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Frequência</Label>
                      <Select 
                        value={form.watch('rfidFrequency')} 
                        onValueChange={(value) => form.setValue('rfidFrequency', value as any)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a frequência" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="125kHz">125 kHz (LF)</SelectItem>
                          <SelectItem value="13.56MHz">13.56 MHz (HF) - Padrão</SelectItem>
                          <SelectItem value="860-960MHz">860-960 MHz (UHF)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Protocolo</Label>
                      <Select 
                        value={form.watch('rfidProtocol')} 
                        onValueChange={(value) => form.setValue('rfidProtocol', value as any)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o protocolo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EM4100">EM4100 (125kHz)</SelectItem>
                          <SelectItem value="ISO14443A">ISO 14443-A (MIFARE)</SelectItem>
                          <SelectItem value="ISO14443B">ISO 14443-B</SelectItem>
                          <SelectItem value="ISO15693">ISO 15693</SelectItem>
                          <SelectItem value="EPC">EPC Gen2 (UHF)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="rfidReadDistance">Distância de Leitura (cm)</Label>
                    <Input
                      id="rfidReadDistance"
                      type="number"
                      min="1"
                      max="100"
                      placeholder="10"
                      {...form.register('rfidReadDistance', { valueAsNumber: true })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Recomendado: 5-15cm para cartões, até 100cm para UHF
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Aba Avançado */}
            <TabsContent value="advanced" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">⚙️ Configurações Avançadas</CardTitle>
                  <CardDescription>Rede, segurança e manutenção</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Rede */}
                  <div>
                    <h4 className="font-medium mb-3">🌐 Configurações de Rede</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="networkIP">Endereço IP</Label>
                        <Input
                          id="networkIP"
                          placeholder="192.168.1.100"
                          {...form.register('networkIP')}
                        />
                      </div>
                      <div>
                        <Label htmlFor="networkPort">Porta</Label>
                        <Input
                          id="networkPort"
                          type="number"
                          min="1"
                          max="65535"
                          placeholder="8080"
                          {...form.register('networkPort', { valueAsNumber: true })}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg mt-3">
                      <div>
                        <Label className="text-sm">Conexão SSL/TLS</Label>
                        <p className="text-xs text-muted-foreground">Criptografia de dados</p>
                      </div>
                      <Switch
                        checked={form.watch('useSSL')}
                        onCheckedChange={(checked) => form.setValue('useSSL', checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Segurança */}
                  <div>
                    <h4 className="font-medium mb-3">🔒 Configurações de Segurança</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="maxFailedAttempts">Máx. Tentativas Falhas</Label>
                        <Input
                          id="maxFailedAttempts"
                          type="number"
                          min="1"
                          max="10"
                          placeholder="3"
                          {...form.register('maxFailedAttempts', { valueAsNumber: true })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="lockoutDuration">Bloqueio (segundos)</Label>
                        <Input
                          id="lockoutDuration"
                          type="number"
                          min="60"
                          max="3600"
                          placeholder="300"
                          {...form.register('lockoutDuration', { valueAsNumber: true })}
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Manutenção */}
                  <div>
                    <h4 className="font-medium mb-3">🔄 Manutenção Automática</h4>
                    <div className="flex items-center justify-between p-3 border rounded-lg mb-3">
                      <div>
                        <Label className="text-sm">Reinicialização Automática</Label>
                        <p className="text-xs text-muted-foreground">Reinicia automaticamente todos os dias</p>
                      </div>
                      <Switch
                        checked={form.watch('autoReboot')}
                        onCheckedChange={(checked) => form.setValue('autoReboot', checked)}
                      />
                    </div>
                    {form.watch('autoReboot') && (
                      <div>
                        <Label htmlFor="rebootTime">Horário da Reinicialização</Label>
                        <Input
                          id="rebootTime"
                          type="time"
                          {...form.register('rebootTime')}
                        />
                        <p className="text-xs text-muted-foreground">
                          Recomendado: 02:00 (madrugada)
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleClose}
              data-testid="button-cancel-device"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={createDeviceMutation.isPending || updateDeviceMutation.isPending}
              data-testid="button-save-device"
            >
              {editingDevice ? 'Atualizar' : 'Criar'} Terminal
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}