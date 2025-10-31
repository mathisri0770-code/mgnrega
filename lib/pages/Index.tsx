import { useState } from "react";
import { DistrictSelector } from "@/components/DistrictSelector";
import { PerformanceDashboard } from "@/components/PerformanceDashboard";
import { Flag } from "lucide-react";

const Index = () => {
  const [selectedDistrict, setSelectedDistrict] = useState<{
    code: string;
    name: string;
  } | null>(null);

  const handleDistrictSelect = (code: string, name: string) => {
    setSelectedDistrict({ code, name });
  };

  const handleBack = () => {
    setSelectedDistrict(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4 py-8">
        {!selectedDistrict ? (
          <div className="space-y-8">
            <div className="text-center space-y-4 py-8">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Flag className="h-12 w-12 text-secondary" />
                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  MGNREGA Dashboard
                </h1>
              </div>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Track employment guarantee performance across Tamil Nadu districts
              </p>
              <p className="text-lg text-muted-foreground">
                तमिलनाडु जिलों में रोजगार गारंटी प्रदर्शन ट्रैक करें
              </p>
            </div>
            
            <DistrictSelector onDistrictSelect={handleDistrictSelect} />
          </div>
        ) : (
          <PerformanceDashboard
            districtCode={selectedDistrict.code}
            districtName={selectedDistrict.name}
            onBack={handleBack}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
