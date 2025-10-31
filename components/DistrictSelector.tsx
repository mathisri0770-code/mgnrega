import { useState, useEffect } from "react";
import { MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface District {
  district_code: string;
  district_name: string;
  district_name_hindi: string | null;
}

interface DistrictSelectorProps {
  onDistrictSelect: (districtCode: string, districtName: string) => void;
}

export const DistrictSelector = ({ onDistrictSelect }: DistrictSelectorProps) => {
  const [districts, setDistricts] = useState<District[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDetecting, setIsDetecting] = useState(false);

  useEffect(() => {
    fetchDistricts();
  }, []);

  const fetchDistricts = async () => {
    const { data, error } = await supabase
      .from("districts")
      .select("district_code, district_name, district_name_hindi")
      .eq("state_code", "33")
      .order("district_name");

    if (error) {
      toast.error("Failed to load districts");
      return;
    }

    setDistricts(data || []);
  };

  const detectLocation = () => {
    setIsDetecting(true);
    
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      setIsDetecting(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        // For demo, we'll select Chennai if location is detected
        // In production, you'd use reverse geocoding to find the actual district
        toast.success("Location detected! Showing Chennai district");
        const chennai = districts.find(d => d.district_name === "Chennai");
        if (chennai) {
          onDistrictSelect(chennai.district_code, chennai.district_name);
        }
        setIsDetecting(false);
      },
      (error) => {
        toast.error("Unable to detect location. Please select manually.");
        setIsDetecting(false);
      }
    );
  };

  const filteredDistricts = districts.filter((district) =>
    district.district_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (district.district_name_hindi && district.district_name_hindi.includes(searchTerm))
  );

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          Select Your District
          <span className="block text-lg text-muted-foreground mt-1">
            अपना जिला चुनें
          </span>
        </h2>
      </div>

      <Button
        onClick={detectLocation}
        disabled={isDetecting}
        size="lg"
        className="w-full bg-accent hover:bg-accent/90"
      >
        <MapPin className="mr-2 h-5 w-5" />
        {isDetecting ? "Detecting..." : "Auto-Detect My Location / स्थान का पता लगाएं"}
      </Button>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search district / जिला खोजें..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 h-12 text-lg"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto p-2">
        {filteredDistricts.map((district) => (
          <Button
            key={district.district_code}
            onClick={() => onDistrictSelect(district.district_code, district.district_name)}
            variant="outline"
            className="h-auto py-4 px-4 justify-start text-left hover:bg-primary hover:text-primary-foreground transition-all"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-base">{district.district_name}</span>
              {district.district_name_hindi && (
                <span className="text-sm opacity-80">{district.district_name_hindi}</span>
              )}
            </div>
          </Button>
        ))}
      </div>

      {filteredDistricts.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No districts found / कोई जिला नहीं मिला
        </div>
      )}
    </div>
  );
};