import { useState, useEffect } from "react";
import { ArrowLeft, RefreshCw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MetricGauge } from "./MetricGauge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PerformanceDashboardProps {
  districtCode: string;
  districtName: string;
  onBack: () => void;
}

interface MetricData {
  metric_name: string;
  metric_value: number;
  metric_unit: string;
}

export const PerformanceDashboard = ({
  districtCode,
  districtName,
  onBack,
}: PerformanceDashboardProps) => {
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataSource, setDataSource] = useState<string>("");

  useEffect(() => {
    fetchDistrictData();
  }, [districtCode]);

  const fetchDistrictData = async (forceRefresh = false) => {
    setIsLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('fetch-mgnrega-data', {
        body: { districtCode, forceRefresh }
      });

      if (error) throw error;

      if (data.data && data.data.length > 0) {
        setMetrics(data.data);
        setDataSource(data.source || 'api');
        
        if (data.source === 'stale_cache') {
          toast.warning(data.warning || "Using cached data");
        } else if (data.source === 'cache') {
          toast.info("Showing cached data");
        } else {
          toast.success("Data loaded successfully");
        }
      } else {
        toast.error("No data available for this district");
      }
    } catch (error: any) {
      console.error('Error fetching data:', error);
      toast.error("Failed to load district data");
    } finally {
      setIsLoading(false);
    }
  };

  const getMetricInfo = (metricName: string) => {
    const info: Record<string, { title: string; titleHindi: string; desc: string; descHindi: string }> = {
      employment_provided: {
        title: "Employment Provided",
        titleHindi: "रोजगार प्रदान किया गया",
        desc: "Total person-days of employment generated under MGNREGA",
        descHindi: "मनरेगा के तहत उत्पन्न रोजगार के कुल व्यक्ति-दिवस"
      },
      budget_utilization: {
        title: "Budget Utilization",
        titleHindi: "बजट उपयोग",
        desc: "Percentage of approved budget that has been spent on works",
        descHindi: "स्वीकृत बजट का प्रतिशत जो कार्यों पर खर्च किया गया है"
      },
      completion_rate: {
        title: "Work Completion Rate",
        titleHindi: "कार्य पूर्णता दर",
        desc: "Percentage of works that have been completed successfully",
        descHindi: "सफलतापूर्वक पूर्ण किए गए कार्यों का प्रतिशत"
      }
    };
    
    return info[metricName] || { title: metricName, titleHindi: metricName, desc: "", descHindi: "" };
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Button onClick={onBack} variant="outline" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">
              {districtName} District
            </h1>
            <p className="text-sm text-muted-foreground">
              MGNREGA Performance Dashboard
            </p>
          </div>
        </div>
        
        <Button
          onClick={() => fetchDistrictData(true)}
          disabled={isLoading}
          variant="outline"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {dataSource === 'stale_cache' && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Showing cached data due to API unavailability. Data may not be current.
          </AlertDescription>
        </Alert>
      )}

      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2">
          <Info className="h-5 w-5" />
          What is MGNREGA? / मनरेगा क्या है?
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          MGNREGA (Mahatma Gandhi National Rural Employment Guarantee Act) provides 100 days of guaranteed wage employment 
          to rural households. It aims to enhance livelihood security and create durable assets in rural areas.
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          मनरेगा ग्रामीण परिवारों को 100 दिन का गारंटीकृत मजदूरी रोजगार प्रदान करता है।
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {metrics.map((metric) => {
            const info = getMetricInfo(metric.metric_name);
            return (
              <MetricGauge
                key={metric.metric_name}
                title={info.title}
                titleHindi={info.titleHindi}
                value={metric.metric_value}
                unit={metric.metric_unit}
                description={info.desc}
                descriptionHindi={info.descHindi}
              />
            );
          })}
        </div>
      )}

      {!isLoading && metrics.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No performance data available for this district yet.
          </p>
        </div>
      )}
    </div>
  );
};