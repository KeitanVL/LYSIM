import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface AreaChartProps {
  title: string;
  data: {
    labels: string[];
    entries: number[];
    exits: number[];
    average?: number[];
  };
  className?: string;
}

export function AreaChart({ title, data, className }: AreaChartProps) {
  const chartData = {
    labels: data.labels,
    datasets: [
      {
        label: 'Entradas',
        data: data.entries,
        borderColor: '#3b82f6',
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 300);
          gradient.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
          gradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.25)');
          gradient.addColorStop(1, 'rgba(59, 130, 246, 0.05)');
          return gradient;
        },
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 3,
        pointRadius: 5,
        pointHoverRadius: 8,
        pointHoverBackgroundColor: '#2563eb',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 4,
        shadowOffsetX: 0,
        shadowOffsetY: 4,
        shadowBlur: 10,
        shadowColor: 'rgba(59, 130, 246, 0.3)',
      },
      {
        label: 'Saídas',
        data: data.exits,
        borderColor: '#f59e0b',
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 300);
          gradient.addColorStop(0, 'rgba(245, 158, 11, 0.5)');
          gradient.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
          gradient.addColorStop(1, 'rgba(245, 158, 11, 0.05)');
          return gradient;
        },
        fill: true,
        tension: 0.4,
        borderWidth: 3,
        pointBackgroundColor: '#f59e0b',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 3,
        pointRadius: 5,
        pointHoverRadius: 8,
        pointHoverBackgroundColor: '#d97706',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 4,
        shadowOffsetX: 0,
        shadowOffsetY: 4,
        shadowBlur: 10,
        shadowColor: 'rgba(245, 158, 11, 0.3)',
      },
      ...(data.average ? [{
        label: 'Média 7 dias',
        data: data.average,
        borderColor: '#94a3b8',
        borderDash: [10, 5],
        fill: false,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: '#64748b',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
      }] : []),
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 2500,
      easing: 'easeInOutCubic' as const,
      delay: (context: any) => {
        let delay = 0;
        if (context.type === 'data' && context.mode === 'default') {
          delay = context.dataIndex * 50;
        }
        return delay;
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#ffffff',
        bodyColor: '#e2e8f0',
        titleFont: {
          size: 14,
          weight: 'bold' as const,
        },
        bodyFont: {
          size: 13,
        },
        padding: 14,
        borderColor: 'rgba(148, 163, 184, 0.3)',
        borderWidth: 1,
        cornerRadius: 12,
        displayColors: true,
        boxWidth: 12,
        boxHeight: 12,
        boxPadding: 8,
        caretSize: 8,
        callbacks: {
          title: (context: any) => {
            return `⏰ ${context[0].label}`;
          },
          label: (context: any) => {
            const icon = context.dataset.label === 'Entradas' ? '📥' : 
                        context.dataset.label === 'Saídas' ? '📤' : '📊';
            return ` ${icon} ${context.dataset.label}: ${context.raw} ${context.raw === 1 ? 'pessoa' : 'pessoas'}`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(148, 163, 184, 0.1)',
          drawBorder: false,
          lineWidth: 1,
        },
        ticks: {
          color: '#64748b',
          font: {
            size: 12,
            weight: 600,
          },
          padding: 8,
          callback: function(value: any) {
            return value + (value === 1 ? ' pessoa' : ' pessoas');
          },
        },
        border: {
          display: false,
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            size: 12,
            weight: 600,
          },
          padding: 8,
        },
        border: {
          display: false,
        },
      },
    },
    interaction: {
      mode: 'nearest' as const,
      axis: 'x' as const,
      intersect: false,
    },
    elements: {
      point: {
        hoverBackgroundColor: '#ffffff',
        hoverBorderWidth: 4,
      },
      line: {
        borderCapStyle: 'round' as const,
        borderJoinStyle: 'round' as const,
      },
    },
  };

  return (
    <Card className={className} data-testid="chart-area-movement">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <div className="flex space-x-2">
            <Badge 
              variant="outline" 
              className="bg-blue-50 text-blue-600 border-blue-300 hover:bg-blue-100 transition-colors duration-200 shadow-sm"
            >
              📥 Entradas
            </Badge>
            <Badge 
              variant="outline" 
              className="bg-amber-50 text-amber-600 border-amber-300 hover:bg-amber-100 transition-colors duration-200 shadow-sm"
            >
              📤 Saídas
            </Badge>
            {data.average && (
              <Badge 
                variant="outline" 
                className="bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100 transition-colors duration-200 shadow-sm"
              >
                📊 Média 7d
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <Line data={chartData} options={options} />
        </div>
      </CardContent>
    </Card>
  );
}
