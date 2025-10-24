import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Plus, Edit, Trash2, UserPlus, X, Upload, Camera } from 'lucide-react';
import { Student as StudentType } from '@shared/schema';

const turmaOptions = ['1º Ano A', '1º Ano B', '2º Ano A', '2º Ano B', '3º Ano A', '3º Ano B'];
const serieOptions = ['1º Ano', '2º Ano', '3º Ano'];

export default function StudentsManagement() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentType | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    ra: '',
    serie: '1º Ano',
    turma: '1º Ano A',
    responsavelId: '',
    photoUrl: ''
  });

  // Fetch students
  const { data: studentsData } = useQuery({
    queryKey: ['/api/students']
  });
  const students = studentsData?.students || [];

  // Fetch users (responsaveis)
  const { data: users = [] } = useQuery({
    queryKey: ['/api/users']
  });
  const responsaveis = users.filter((user: any) => user.role === 'responsavel');

  // Mutations
  const createStudentMutation = useMutation({
    mutationFn: async (studentData: any) => {
      const response = await apiRequest('POST', '/api/students', studentData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      closeDialog();
      toast({ title: 'Sucesso', description: 'Aluno criado com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  const updateStudentMutation = useMutation({
    mutationFn: async (studentData: any) => {
      const { id, ...data } = studentData;
      const response = await apiRequest('PUT', `/api/students/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      closeDialog();
      toast({ title: 'Sucesso', description: 'Aluno atualizado com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (studentId: string) => {
      await apiRequest('DELETE', `/api/students/${studentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      toast({ title: 'Sucesso', description: 'Aluno removido com sucesso!' });
    },
  });

  const openNewStudentDialog = () => {
    setEditingStudent(null);
    setFormData({
      name: '',
      ra: '',
      serie: '1º Ano',
      turma: '1º Ano A',
      responsavelId: '',
      photoUrl: ''
    });
    setSelectedFile(null);
    setPreviewUrl('');
    setDialogOpen(true);
  };

  const openEditDialog = (student: StudentType) => {
    setEditingStudent(student);
    setFormData({
      name: student.name || '',
      ra: student.ra || '',
      serie: student.serie || '1º Ano',
      turma: student.turma || '1º Ano A',
      responsavelId: (student as any).responsavelId || '',
      photoUrl: (student as any).photoUrl || ''
    });
    setSelectedFile(null);
    setPreviewUrl((student as any).photoUrl || '');
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingStudent(null);
    setSelectedFile(null);
    setPreviewUrl('');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({ 
          title: 'Erro', 
          description: 'Arquivo muito grande. Máximo 5MB.', 
          variant: 'destructive' 
        });
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        toast({ 
          title: 'Erro', 
          description: 'Apenas arquivos de imagem são permitidos.', 
          variant: 'destructive' 
        });
        return;
      }

      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadPhoto = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('photo', file);
    
    const response = await fetch('/api/upload-photo', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('Erro ao fazer upload da foto');
    }
    
    const result = await response.json();
    return result.photoUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let photoUrl = formData.photoUrl;
    
    // Upload photo if selected
    if (selectedFile) {
      try {
        photoUrl = await uploadPhoto(selectedFile);
      } catch (error) {
        toast({ 
          title: 'Erro', 
          description: 'Erro ao fazer upload da foto', 
          variant: 'destructive' 
        });
        return;
      }
    }
    
    const submitData = { ...formData, photoUrl };
    
    if (editingStudent) {
      updateStudentMutation.mutate({ id: editingStudent.id, ...submitData });
    } else {
      createStudentMutation.mutate(submitData);
    }
  };

  const handleDelete = (studentId: string) => {
    if (confirm('Tem certeza que deseja remover este aluno?')) {
      deleteStudentMutation.mutate(studentId);
    }
  };

  const getResponsavelName = (responsavelId: string) => {
    const responsavel = users.find((user: any) => user.id === responsavelId);
    return responsavel ? `${responsavel.firstName} ${responsavel.lastName}` : 'Não vinculado';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestão de Alunos</h1>
          <p className="text-gray-600 mt-1">Gerencie alunos, turmas e vínculos com responsáveis</p>
        </div>
        
        <Button 
          onClick={openNewStudentDialog}
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 text-base font-semibold"
        >
          <UserPlus className="h-5 w-5 mr-2" />
          Novo Aluno
        </Button>
      </div>

      {/* Students Grid */}
      <div className="grid gap-4">
        {students.map((student: StudentType) => (
          <Card key={student.id} className="border-2 hover:border-green-300 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center text-white font-bold text-xl overflow-hidden">
                    {(student as any).photoUrl ? (
                      <img 
                        src={(student as any).photoUrl} 
                        alt={student.name} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      student.name?.split(' ').map(n => n[0]).join('').substring(0, 2)
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-lg text-gray-900">
                      {student.name}
                    </div>
                    <div className="text-gray-600">RA: {student.ra}</div>
                    <div className="flex gap-2 mt-1">
                      <Badge className="bg-blue-100 text-blue-800">
                        {student.serie}
                      </Badge>
                      <Badge className="bg-purple-100 text-purple-800">
                        {student.turma}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Responsável: {getResponsavelName((student as any).responsavelId)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => openEditDialog(student)}
                    className="border-green-300 text-green-700 hover:bg-green-50"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleDelete(student.id)}
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Excluir
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {students.length === 0 && (
          <Card className="border-2 border-dashed border-gray-300">
            <CardContent className="p-12 text-center">
              <UserPlus className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum aluno cadastrado</h3>
              <p className="text-gray-600 mb-4">Comece criando o primeiro aluno da escola</p>
              <Button onClick={openNewStudentDialog} className="bg-green-600 hover:bg-green-700">
                Criar Primeiro Aluno
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[95vh] overflow-y-auto">
          <DialogHeader className="flex flex-row items-center justify-between border-b pb-4">
            <DialogTitle className="text-2xl font-bold text-gray-900">
              {editingStudent ? '✏️ Editar Aluno' : '➕ Novo Aluno'}
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={closeDialog}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            {/* Photo Upload */}
            <div className="p-6 bg-gray-50 border-2 border-gray-200 rounded-xl">
              <h3 className="font-bold text-lg mb-4 text-gray-800 flex items-center">
                📸 FOTO DO ALUNO
              </h3>
              
              <div className="flex items-center space-x-6">
                <div className="w-24 h-24 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden">
                  {previewUrl ? (
                    <img 
                      src={previewUrl} 
                      alt="Preview" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="h-8 w-8 text-gray-500" />
                  )}
                </div>
                
                <div className="flex-1">
                  <Label className="text-base font-semibold">Selecionar Foto</Label>
                  <div className="mt-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="photo-upload"
                    />
                    <label 
                      htmlFor="photo-upload"
                      className="cursor-pointer inline-flex items-center px-4 py-2 border-2 border-blue-300 rounded-lg text-blue-700 hover:bg-blue-50 transition-colors"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Escolher Arquivo
                    </label>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    JPG, PNG ou GIF. Máximo 5MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Student Info */}
            <div className="space-y-4">
              <div>
                <Label className="text-base font-semibold">Nome Completo *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Digite o nome completo do aluno"
                  className="mt-2 p-3 text-base"
                  required
                />
              </div>

              <div>
                <Label className="text-base font-semibold">RA (Registro Acadêmico) *</Label>
                <Input
                  value={formData.ra}
                  onChange={(e) => setFormData(prev => ({ ...prev, ra: e.target.value }))}
                  placeholder="Ex: 2024001"
                  className="mt-2 p-3 text-base"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-base font-semibold">Série *</Label>
                  <select 
                    value={formData.serie}
                    onChange={(e) => setFormData(prev => ({ ...prev, serie: e.target.value }))}
                    className="w-full mt-2 p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none text-base bg-white"
                    required
                  >
                    {serieOptions.map(serie => (
                      <option key={serie} value={serie}>{serie}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-base font-semibold">Turma *</Label>
                  <select 
                    value={formData.turma}
                    onChange={(e) => setFormData(prev => ({ ...prev, turma: e.target.value }))}
                    className="w-full mt-2 p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none text-base bg-white"
                    required
                  >
                    {turmaOptions.map(turma => (
                      <option key={turma} value={turma}>{turma}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Responsavel Linking */}
            <div className="p-6 bg-orange-50 border-2 border-orange-300 rounded-xl">
              <h3 className="font-bold text-lg mb-4 text-orange-800 flex items-center">
                👨‍👩‍👧‍👦 VINCULAÇÃO COM RESPONSÁVEL
              </h3>
              <div>
                <Label className="text-base font-semibold">Responsável *</Label>
                <select 
                  value={formData.responsavelId}
                  onChange={(e) => setFormData(prev => ({ ...prev, responsavelId: e.target.value }))}
                  className="w-full mt-2 p-3 border-2 border-orange-300 rounded-lg focus:border-orange-500 focus:outline-none text-base bg-white"
                  required
                >
                  <option value="">🔗 Selecione um responsável...</option>
                  {responsaveis.map((responsavel: any) => (
                    <option key={responsavel.id} value={responsavel.id}>
                      {responsavel.firstName} {responsavel.lastName} - {responsavel.email}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-orange-700 mt-1">
                  O aluno será vinculado ao responsável selecionado
                </p>
                {responsaveis.length === 0 && (
                  <p className="text-sm text-red-600 mt-1">
                    ⚠️ Nenhum responsável encontrado. Crie responsáveis primeiro na gestão de usuários.
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={closeDialog}
                className="px-6 py-3 text-base"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={createStudentMutation.isPending || updateStudentMutation.isPending}
                className="bg-green-600 hover:bg-green-700 px-6 py-3 text-base font-semibold"
              >
                {editingStudent ? 'Atualizar Aluno' : 'Criar Aluno'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}