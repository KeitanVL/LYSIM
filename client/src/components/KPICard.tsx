import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  iconColor?: string;
  change?: {
    value: number;
    label?: string;
    isPositive?: boolean;
  };
  sparkline?: number[];
  className?: string;
}

export function KPICard({ 
  title, 
  value, 
  icon: Icon, 
  iconColor = 'text-primary',
  change,
  sparkline,
  className 
}: KPICardProps) {
  const formatValue = (val: number | string) => {
    if (typeof val === 'number') {
      return val.toLocaleString('pt-BR');
    }
    return val;
  };

  const getTrendIcon = () => {
    if (!change) return null;
    
    if (change.value > 0) {
      return <TrendingUp className="h-3 w-3" />;
    } else if (change.value < 0) {
      return <TrendingDown className="h-3 w-3" />;
    } else {
      return <Minus className="h-3 w-3" />;
    }
  };

  const getTrendColor = () => {
    if (!change) return '';
    
    if (change.isPositive === undefined) {
      return change.value > 0 ? 'text-green-600' : 'text-red-600';
    }
    
    return change.isPositive ? 'text-green-600' : 'text-red-600';
  };

  return (
    <Card className={cn("", className)} data-testid={`card-kpi-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={cn("p-2 rounded-lg bg-opacity-10", iconColor.replace('text-', 'bg-'))}>
            <Icon className={cn("h-5 w-5", iconColor)} />
          </div>
        </div>
        
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground" data-testid={`text-kpi-title-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {title}
          </p>
          <p className="text-3xl font-bold" data-testid={`text-kpi-value-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {formatValue(value)}
          </p>
          
          {change && (
            <div className="flex items-center space-x-2">
              <span className={cn("text-sm flex items-center space-x-1", getTrendColor())}>
                {getTrendIcon()}
                <span data-testid={`text-kpi-change-${title.toLowerCase().replace(/\s+/g, '-')}`}>
                  {change.value > 0 ? '+' : ''}{change.value.toFixed(1)}%
                </span>
              </span>
              {change.label && (
                <span className="text-sm text-muted-foreground">
                  {change.label}
                </span>
              )}
            </div>
          )}
          
          {sparkline && sparkline.length > 0 && (
            <div className="h-8 w-full">
              {/* Simple sparkline visualization - could be enhanced with a chart library */}
              <div className="flex items-end h-full space-x-1">
                {sparkline.map((value, index) => {
                  const max = Math.max(...sparkline);
                  const height = (value / max) * 100;
                  return (
                    <div
                      key={index}
                      className="bg-primary/30 flex-1 rounded-sm"
                      style={{ height: `${height}%` }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
