import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertReportSchema } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';
import { FileBarChart, Plus, Download, Send, Calendar, Filter, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Report, InsertReport } from '@shared/schema';
import { z } from 'zod';

const reportFormSchema = insertReportSchema.extend({
  deliveryEmails: z.array(z.string().email()).optional(),
  deliveryPhones: z.array(z.string()).optional(),
  filters: z.object({
    from: z.string().optional(),
    to: z.string().optional(),
    grade: z.string().optional(),
    classroom: z.string().optional(),
    includeInactive: z.boolean().optional(),
  }),
});

const REPORT_TYPES = [
  { value: 'attendance_by_grade', label: 'Assiduidade por Série' },
  { value: 'punctuality', label: 'Pontualidade' },
  { value: 'top_delays', label: 'Top Atrasos' },
  { value: 'absences_by_class', label: 'Ausências por Turma' },
  { value: 'device_usage', label: 'Uso de Dispositivos' },
  { value: 'monthly_summary', label: 'Resumo Mensal' },
];

export default function Reports() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [exportingType, setExportingType] = useState<string | null>(null);

  // Form setup
  const form = useForm<z.infer<typeof reportFormSchema>>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      name: '',
      type: '',
      deliveryEmails: [],
      deliveryPhones: [],
      filters: {
        from: '',
        to: '',
        grade: '',
        classroom: '',
        includeInactive: false,
      },
    },
  });

  // Fetch reports
  const { data: reports, isLoading } = useQuery({
    queryKey: ['/api/reports'],
  });

  // Create report mutation
  const createMutation = useMutation({
    mutationFn: async (data: z.infer<typeof reportFormSchema>) => {
      const payload = {
        ...data,
        filters: JSON.stringify(data.filters),
      };
      return await apiRequest('POST', '/api/reports', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reports'] });
      setIsFormOpen(false);
      form.reset();
      
      toast({
        title: 'Relatório agendado',
        description: 'Relatório será processado e enviado via n8n',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Falha ao agendar relatório',
        variant: 'destructive',
      });
    },
  });

  // Export report mutation
  const exportMutation = useMutation({
    mutationFn: async ({ type, filters }: { type: string; filters: any }) => {
      const params = new URLSearchParams({
        type,
        ...filters,
        format: 'csv'
      });
      
      const response = await fetch(`/api/reports/export?${params}`);
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-${type}-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: 'Relatório exportado',
        description: 'Arquivo CSV baixado com sucesso',
      });
      setExportingType(null);
    },
    onError: () => {
      toast({
        title: 'Erro na exportação',
        description: 'Falha ao gerar arquivo CSV',
        variant: 'destructive',
      });
      setExportingType(null);
    },
  });

  const handleCreate = () => {
    form.reset();
    setIsFormOpen(true);
  };

  const handleQuickExport = (type: string) => {
    setExportingType(type);
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    
    exportMutation.mutate({
      type,
      filters: {
        from: lastMonth.toISOString().split('T')[0],
        to: today.toISOString().split('T')[0],
      }
    });
  };

  const onSubmit = (data: z.infer<typeof reportFormSchema>) => {
    createMutation.mutate(data);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-reports-title">
            Relatórios
          </h1>
          <p className="text-muted-foreground">
            Gere relatórios personalizados e configure agendamentos automáticos
          </p>
        </div>
        
        <Button onClick={handleCreate} data-testid="button-create-report">
          <Plus className="h-4 w-4 mr-2" />
          Novo Relatório
        </Button>
      </div>

      {/* Quick Export Section */}
      <Card data-testid="card-quick-exports">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Exportação Rápida</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {REPORT_TYPES.map((reportType) => (
              <Card key={reportType.value} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium" data-testid={`text-report-type-${reportType.value}`}>
                        {reportType.label}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Último mês
                      </p>
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickExport(reportType.value)}
                      disabled={exportingType === reportType.value}
                      data-testid={`button-export-${reportType.value}`}
                    >
                      {exportingType === reportType.value ? (
                        'Exportando...'
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-2" />
                          CSV
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Scheduled Reports */}
      <Card data-testid="card-scheduled-reports">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5" />
            <span>Relatórios Agendados</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : reports?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileBarChart className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Nenhum relatório agendado</p>
              <p className="text-sm">Configure relatórios automáticos para receber por e-mail ou WhatsApp</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports?.map((report: Report, index) => {
                let filters;
                try {
                  filters = typeof report.filters === 'string' ? JSON.parse(report.filters) : report.filters;
                } catch {
                  filters = {};
                }
                
                return (
                  <div key={report.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium" data-testid={`text-scheduled-report-name-${index}`}>
                          {report.name}
                        </h3>
                        <Badge variant="outline">{report.type}</Badge>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        <span>Criado {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true, locale: ptBR })}</span>
                        {report.deliveryEmails && report.deliveryEmails.length > 0 && (
                          <span className="ml-4">E-mails: {report.deliveryEmails.length}</span>
                        )}
                        {report.deliveryPhones && report.deliveryPhones.length > 0 && (
                          <span className="ml-4">WhatsApp: {report.deliveryPhones.length}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleQuickExport(report.type)}
                        data-testid={`button-regenerate-report-${index}`}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Gerar Agora
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Report Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-report-form">
          <DialogHeader>
            <DialogTitle>Novo Relatório Agendado</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome do Relatório</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="ex: Relatório Mensal de Presença"
                          data-testid="input-report-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Relatório</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-report-type">
                            <SelectValue placeholder="Selecionar tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {REPORT_TYPES.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Filters */}
              <div className="space-y-4">
                <h3 className="font-medium">Filtros</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="filters.from"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data Inicial</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="date"
                            data-testid="input-report-from"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="filters.to"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data Final</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="date"
                            data-testid="input-report-to"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="filters.grade"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Série (opcional)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-report-grade">
                              <SelectValue placeholder="Todas as séries" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">Todas</SelectItem>
                            <SelectItem value="1">1º Ano</SelectItem>
                            <SelectItem value="2">2º Ano</SelectItem>
                            <SelectItem value="3">3º Ano</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="filters.classroom"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Turma (opcional)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-report-classroom">
                              <SelectValue placeholder="Todas as turmas" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">Todas</SelectItem>
                            <SelectItem value="A">A</SelectItem>
                            <SelectItem value="B">B</SelectItem>
                            <SelectItem value="C">C</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Delivery Options */}
              <div className="space-y-4">
                <h3 className="font-medium">Entrega</h3>
                
                <FormField
                  control={form.control}
                  name="deliveryEmails"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mails para Entrega</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="email1@escola.com, email2@escola.com"
                          value={field.value?.join(', ') || ''}
                          onChange={(e) => {
                            const emails = e.target.value.split(',').map(email => email.trim()).filter(Boolean);
                            field.onChange(emails);
                          }}
                          data-testid="textarea-report-emails"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="deliveryPhones"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefones para WhatsApp</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="+5511999999999, +5511888888888"
                          value={field.value?.join(', ') || ''}
                          onChange={(e) => {
                            const phones = e.target.value.split(',').map(phone => phone.trim()).filter(Boolean);
                            field.onChange(phones);
                          }}
                          data-testid="textarea-report-phones"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsFormOpen(false)}
                  data-testid="button-cancel-report"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  data-testid="button-schedule-report"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {createMutation.isPending ? 'Agendando...' : 'Agendar Relatório'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
