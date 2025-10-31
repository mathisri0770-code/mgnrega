import { CheckCircle2, AlertCircle, XCircle, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";

interface MetricGaugeProps {
  title: string;
  titleHindi: string;
  value: number;
  unit: string;
  description: string;
  descriptionHindi: string;
}

export const MetricGauge = ({ 
  title, 
  titleHindi, 
  value, 
  unit,
  description,
  descriptionHindi 
}: MetricGaugeProps) => {
  const getPerformanceLevel = (val: number) => {
    if (val >= 75) return { color: "success", icon: CheckCircle2, label: "Excellent / उत्कृष्ट", bg: "bg-green-50 dark:bg-green-950" };
    if (val >= 50) return { color: "warning", icon: AlertCircle, label: "Good / अच्छा", bg: "bg-yellow-50 dark:bg-yellow-950" };
    return { color: "danger", icon: XCircle, label: "Needs Improvement / सुधार की आवश्यकता", bg: "bg-red-50 dark:bg-red-950" };
  };

  const performance = getPerformanceLevel(value);
  const Icon = performance.icon;
  const displayValue = unit === 'percentage' ? `${value.toFixed(1)}%` : value.toLocaleString('en-IN');

  return (
    <Card className={`p-6 ${performance.bg} border-2 transition-all hover:shadow-lg`}>
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-foreground">{title}</h3>
            <p className="text-sm text-muted-foreground">{titleHindi}</p>
          </div>
          <Icon className={`h-8 w-8 text-${performance.color}`} />
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-foreground">{displayValue}</span>
            {unit === 'person-days' && (
              <span className="text-lg text-muted-foreground">days</span>
            )}
          </div>

          {/* Progress bar */}
          {unit === 'percentage' && (
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full bg-${performance.color} transition-all duration-500 rounded-full`}
                style={{ width: `${Math.min(value, 100)}%` }}
              />
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{performance.label}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-border/50">
          <p className="text-sm text-foreground leading-relaxed">{description}</p>
          <p className="text-xs text-muted-foreground mt-1">{descriptionHindi}</p>
        </div>
      </div>
    </Card>
  );
};