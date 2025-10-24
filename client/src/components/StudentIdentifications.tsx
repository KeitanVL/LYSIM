import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Plus, Edit, Trash2, QrCode, CreditCard, Fingerprint, Check, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import type { Student, StudentIdentification } from '@shared/schema';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const identificationSchema = z.object({
  type: z.enum(['biometry', 'rfid', 'qr']),
  identifier: z.string().min(1, 'Identificador é obrigatório'),
  quality: z.number().optional(),
});

type IdentificationFormData = z.infer<typeof identificationSchema>;

interface StudentIdentificationsProps {
  student: Student;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StudentIdentifications({ student, open, onOpenChange }: StudentIdentificationsProps) {
  const [isAddingIdentification, setIsAddingIdentification] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch student identifications
  const { data: identifications = [], isLoading } = useQuery<StudentIdentification[]>({
    queryKey: [`/api/students/${student.id}/identifications`],
    enabled: open,
  });

  // Add identification form
  const form = useForm<IdentificationFormData>({
    resolver: zodResolver(identificationSchema),
    defaultValues: {
      type: 'rfid',
      identifier: '',
    },
  });

  // Add identification mutation
  const addIdentificationMutation = useMutation({
    mutationFn: async (data: IdentificationFormData) => {
      const response = await apiRequest('POST', `/api/students/${student.id}/identifications`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/students/${student.id}/identifications`] });
      setIsAddingIdentification(false);
      form.reset();
      toast({
        title: "Identificação adicionada",
        description: "A nova identificação foi cadastrada com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Falha ao adicionar identificação",
        variant: "destructive",
      });
    },
  });

  // Generate QR Code mutation
  const generateQrMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/students/${student.id}/generate-qr`, {});
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/students/${student.id}/identifications`] });
      toast({
        title: "QR Code gerado",
        description: `QR Code criado para ${student.name}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Falha ao gerar QR Code",
        variant: "destructive",
      });
    },
  });

  // Delete identification mutation
  const deleteIdentificationMutation = useMutation({
    mutationFn: async (identificationId: string) => {
      await apiRequest('DELETE', `/api/identifications/${identificationId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/students/${student.id}/identifications`] });
      toast({
        title: "Identificação removida",
        description: "A identificação foi removida com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Falha ao remover identificação",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: IdentificationFormData) => {
    addIdentificationMutation.mutate(data);
  };

  const handleDeleteIdentification = (identification: StudentIdentification) => {
    if (confirm(`Tem certeza que deseja remover a identificação ${getMethodName(identification.type)}?`)) {
      deleteIdentificationMutation.mutate(identification.id);
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'biometry':
        return <Fingerprint className="h-4 w-4" />;
      case 'rfid':
        return <CreditCard className="h-4 w-4" />;
      case 'qr':
        return <QrCode className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getMethodName = (method: string) => {
    switch (method) {
      case 'biometry':
        return 'Biometria';
      case 'rfid':
        return 'RFID';
      case 'qr':
        return 'QR Code';
      default:
        return method;
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'biometry':
        return 'bg-green-100 text-green-800';
      case 'rfid':
        return 'bg-blue-100 text-blue-800';
      case 'qr':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl" data-testid="dialog-student-identifications">
        <DialogHeader>
          <DialogTitle>
            Identificações de {student.name}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={() => setIsAddingIdentification(true)}
              size="sm"
              data-testid="button-add-identification"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Identificação
            </Button>
            
            <Button
              onClick={() => generateQrMutation.mutate()}
              disabled={generateQrMutation.isPending}
              size="sm"
              variant="outline"
              data-testid="button-generate-qr"
            >
              <QrCode className="h-4 w-4 mr-2" />
              {generateQrMutation.isPending ? 'Gerando...' : 'Gerar QR Code'}
            </Button>
          </div>

          {/* Add Identification Form */}
          {isAddingIdentification && (
            <Card>
              <CardHeader>
                <CardTitle>Nova Identificação</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tipo</FormLabel>
                            <Select
                              value={field.value}
                              onValueChange={field.onChange}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-identification-type">
                                  <SelectValue placeholder="Selecione o tipo" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="biometry">Biometria</SelectItem>
                                <SelectItem value="rfid">RFID</SelectItem>
                                <SelectItem value="qr">QR Code</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="identifier"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Identificador</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Hash biométrico, TAG RFID, etc."
                                data-testid="input-identifier"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="quality"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Qualidade (0-1)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                max="1"
                                placeholder="0.95"
                                data-testid="input-quality"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                                value={field.value || ''}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={addIdentificationMutation.isPending}
                        data-testid="button-save-identification"
                      >
                        {addIdentificationMutation.isPending ? 'Salvando...' : 'Salvar'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddingIdentification(false)}
                        data-testid="button-cancel-identification"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}

          {/* Identifications List */}
          <Card>
            <CardHeader>
              <CardTitle>Identificações Cadastradas</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">Carregando identificações...</div>
              ) : identifications.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Fingerprint className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                  <p>Nenhuma identificação cadastrada</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Identificador</TableHead>
                      <TableHead>Qualidade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Último Uso</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {identifications.map((identification: StudentIdentification) => (
                      <TableRow key={identification.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getMethodIcon(identification.type)}
                            <Badge
                              variant="secondary"
                              className={getMethodColor(identification.type)}
                            >
                              {getMethodName(identification.type)}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                            {identification.identifier.length > 20 
                              ? `${identification.identifier.substring(0, 20)}...` 
                              : identification.identifier
                            }
                          </code>
                        </TableCell>
                        <TableCell>
                          {identification.quality ? 
                            `${(Number(identification.quality) * 100).toFixed(1)}%` : 
                            '-'
                          }
                        </TableCell>
                        <TableCell>
                          <Badge variant={identification.isActive ? "default" : "secondary"}>
                            {identification.isActive ? (
                              <>
                                <Check className="h-3 w-3 mr-1" />
                                Ativo
                              </>
                            ) : (
                              <>
                                <X className="h-3 w-3 mr-1" />
                                Inativo
                              </>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {identification.lastUsed 
                            ? formatDistanceToNow(new Date(identification.lastUsed), { 
                                addSuffix: true, 
                                locale: ptBR 
                              })
                            : 'Nunca usado'
                          }
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteIdentification(identification)}
                            disabled={deleteIdentificationMutation.isPending}
                            data-testid={`button-delete-${identification.type}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}