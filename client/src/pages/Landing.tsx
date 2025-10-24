import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { School, BarChart3, Users, Shield } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center">
              <School className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-4" data-testid="text-landing-title">
            Escola Monitor
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Sistema completo de monitoramento escolar com dashboards em tempo real, 
            integrações WhatsApp e gestão inteligente de presença.
          </p>
          <Button size="lg" asChild data-testid="button-login">
            <a href="/api/login">
              Fazer Login
            </a>
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-chart-1/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="h-6 w-6 text-chart-1" />
              </div>
              <CardTitle>Dashboards Inteligentes</CardTitle>
              <CardDescription>
                Visualize KPIs em tempo real com gráficos interativos e insights automatizados
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-chart-2/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Users className="h-6 w-6 text-chart-2" />
              </div>
              <CardTitle>Gestão Completa</CardTitle>
              <CardDescription>
                Gerencie alunos, dispositivos, regras e alertas em uma plataforma unificada
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-chart-3/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Shield className="h-6 w-6 text-chart-3" />
              </div>
              <CardTitle>Segurança Avançada</CardTitle>
              <CardDescription>
                Autenticação robusta com múltiplos perfis e auditoria completa de ações
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Features List */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-center">Recursos Principais</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Monitoramento</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Dashboard Overview com KPIs em tempo real</li>
                  <li>• Feed de eventos ao vivo via SSE</li>
                  <li>• Presença por biometria, RFID e QR Code</li>
                  <li>• Relatórios automatizados</li>
                </ul>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Integrações</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• WhatsApp via webhooks n8n</li>
                  <li>• Múltiplos dispositivos/terminais</li>
                  <li>• API REST completa</li>
                  <li>• Exportação de dados (CSV)</li>
                </ul>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Gestão</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Cadastro de alunos e responsáveis</li>
                  <li>• Sistema de regras automatizadas</li>
                  <li>• Alertas críticos configuráveis</li>
                  <li>• Controle de acesso por perfil</li>
                </ul>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Segurança</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Autenticação Bearer com refresh tokens</li>
                  <li>• Rate limiting inteligente</li>
                  <li>• Logs de auditoria completos</li>
                  <li>• Impersonificação para suporte</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="text-center mt-16">
          <p className="text-muted-foreground mb-4">
            Pronto para modernizar o monitoramento da sua escola?
          </p>
          <Button variant="outline" size="lg" asChild data-testid="button-login-bottom">
            <a href="/api/login">
              Acessar Sistema
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
