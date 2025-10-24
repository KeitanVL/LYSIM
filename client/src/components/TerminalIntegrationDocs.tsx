import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Copy, Terminal, Smartphone, Wifi } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function TerminalIntegrationDocs() {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copiado para a área de transferência!' });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            📚 Integração com Terminais Reais
          </CardTitle>
          <CardDescription>
            Guia completo para conectar dispositivos biométricos, RFID e QR Code ao sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Visão Geral */}
          <div>
            <h3 className="text-lg font-semibold mb-3">🔗 Visão Geral da Integração</h3>
            <p className="text-muted-foreground mb-4">
              O sistema suporta três tipos de identificação que podem ser usados individualmente ou em conjunto:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Terminal className="h-5 w-5 text-blue-500" />
                  <span className="font-medium">Biometria</span>
                </div>
                <p className="text-sm text-muted-foreground">Impressão digital com templates ISO/ANSI</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Wifi className="h-5 w-5 text-green-500" />
                  <span className="font-medium">RFID</span>
                </div>
                <p className="text-sm text-muted-foreground">Cartões 125kHz, 13.56MHz ou UHF</p>
              </Card>
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Smartphone className="h-5 w-5 text-purple-500" />
                  <span className="font-medium">QR Code</span>
                </div>
                <p className="text-sm text-muted-foreground">Códigos QR temporários ou permanentes</p>
              </Card>
            </div>
          </div>

          <Separator />

          {/* Autenticação */}
          <div>
            <h3 className="text-lg font-semibold mb-3">🔐 Autenticação do Terminal</h3>
            <p className="text-muted-foreground mb-4">
              Primeiro, seu terminal precisa se autenticar no sistema:
            </p>
            
            <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Badge variant="outline">POST</Badge>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => copyToClipboard(`curl -X POST https://seu-dominio.replit.app/api/terminal/auth \\
  -H "Content-Type: application/json" \\
  -d '{
    "device_token": "SEU_DEVICE_TOKEN",
    "device_secret": "SEU_DEVICE_SECRET"
  }'`)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <code className="text-sm">
                <span className="text-blue-600">/api/terminal/auth</span>
              </code>
              <pre className="text-xs mt-2 text-muted-foreground">
{`{
  "device_token": "SEU_DEVICE_TOKEN",
  "device_secret": "SEU_DEVICE_SECRET"
}`}
              </pre>
            </div>

            <div className="mt-3 p-3 bg-green-50 dark:bg-green-950 rounded-lg">
              <p className="text-sm text-green-800 dark:text-green-200">
                <strong>✅ Resposta de Sucesso:</strong> Retorna as configurações do terminal e confirma a conexão
              </p>
            </div>
          </div>

          <Separator />

          {/* Envio de Eventos */}
          <div>
            <h3 className="text-lg font-semibold mb-3">📤 Envio de Eventos de Presença</h3>
            <p className="text-muted-foreground mb-4">
              Quando um aluno é identificado, envie o evento para o sistema:
            </p>

            <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Badge variant="outline">POST</Badge>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => copyToClipboard(`curl -X POST https://seu-dominio.replit.app/api/terminal/event \\
  -H "Content-Type: application/json" \\
  -H "X-Device-Token: SEU_DEVICE_TOKEN" \\
  -H "X-Device-Secret: SEU_DEVICE_SECRET" \\
  -d '{
    "student_identifier": "123456789",
    "identification_method": "biometry",
    "event_type": "entry",
    "confidence_score": 0.95,
    "timestamp": "2025-01-09T14:30:00Z"
  }'`)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <code className="text-sm">
                <span className="text-blue-600">/api/terminal/event</span>
              </code>
              <pre className="text-xs mt-2 text-muted-foreground">
{`{
  "student_identifier": "123456789",
  "identification_method": "biometry|rfid|qr",
  "event_type": "entry|exit",
  "confidence_score": 0.95,
  "biometric_data": { ... },
  "rfid_data": { ... },
  "qr_data": { ... },
  "timestamp": "2025-01-09T14:30:00Z"
}`}
              </pre>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>identification_method:</strong><br />
                  • biometry<br />
                  • rfid<br />
                  • qr
                </p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <p className="text-sm text-green-800 dark:text-green-200">
                  <strong>event_type:</strong><br />
                  • entry (entrada)<br />
                  • exit (saída)
                </p>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-950 rounded-lg">
                <p className="text-sm text-purple-800 dark:text-purple-200">
                  <strong>student_identifier:</strong><br />
                  RA do aluno, tag RFID<br />
                  ou hash biométrico
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Sincronização */}
          <div>
            <h3 className="text-lg font-semibold mb-3">🔄 Sincronização de Configurações</h3>
            <p className="text-muted-foreground mb-4">
              Busque as configurações atualizadas do terminal:
            </p>

            <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <Badge variant="outline">GET</Badge>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => copyToClipboard(`curl -X GET https://seu-dominio.replit.app/api/terminal/config \\
  -H "X-Device-Token: SEU_DEVICE_TOKEN" \\
  -H "X-Device-Secret: SEU_DEVICE_SECRET"`)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <code className="text-sm">
                <span className="text-blue-600">/api/terminal/config</span>
              </code>
            </div>

            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                <strong>💡 Dica:</strong> Chame este endpoint periodicamente para sincronizar configurações alteradas no painel administrativo
              </p>
            </div>
          </div>

          <Separator />

          {/* Configurações por Tipo */}
          <div>
            <h3 className="text-lg font-semibold mb-3">⚙️ Configurações por Tipo de Terminal</h3>
            
            <div className="space-y-4">
              {/* Biometria */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    👆 Terminal Biométrico
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <strong>Threshold:</strong> 0.1 - 1.0 (padrão: 0.7)
                    </div>
                    <div>
                      <strong>Template:</strong> ISO, ANSI, Proprietário
                    </div>
                    <div>
                      <strong>Max. Cadastros:</strong> 1-10 por pessoa
                    </div>
                    <div>
                      <strong>Qualidade Mín.:</strong> Configurável
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* RFID */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    📡 Terminal RFID
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <strong>Frequências:</strong> 125kHz, 13.56MHz, UHF
                    </div>
                    <div>
                      <strong>Protocolos:</strong> EM4100, ISO14443A/B, EPC
                    </div>
                    <div>
                      <strong>Distância:</strong> 1-100cm
                    </div>
                    <div>
                      <strong>Cartões:</strong> MIFARE, HID, EM, etc.
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* QR Code */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    📱 Terminal QR Code
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <strong>Formato:</strong> QR Code padrão
                    </div>
                    <div>
                      <strong>Criptografia:</strong> AES256 opcional
                    </div>
                    <div>
                      <strong>Expiração:</strong> 1-60 minutos
                    </div>
                    <div>
                      <strong>Câmera:</strong> Auto-focus, LED
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <Separator />

          {/* Dicas de Implementação */}
          <div>
            <h3 className="text-lg font-semibold mb-3">💡 Dicas de Implementação</h3>
            <div className="space-y-3">
              <div className="p-4 bg-amber-50 dark:bg-amber-950 rounded-lg">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  <strong>🔄 Heartbeat:</strong> Envie um ping a cada 30 segundos para manter o status "online"
                </p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                <p className="text-sm text-green-800 dark:text-green-200">
                  <strong>🛡️ Segurança:</strong> Use HTTPS em produção e armazene tokens com segurança
                </p>
              </div>
              <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>📊 Logs:</strong> Monitore os logs do sistema para debug de integrações
                </p>
              </div>
              <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
                <p className="text-sm text-purple-800 dark:text-purple-200">
                  <strong>🔧 Testes:</strong> Use ferramentas como curl ou Postman para testar os endpoints
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}