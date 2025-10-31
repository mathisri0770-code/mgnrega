-- Create table for district information
CREATE TABLE public.districts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  state_code TEXT NOT NULL,
  state_name TEXT NOT NULL,
  district_code TEXT NOT NULL UNIQUE,
  district_name TEXT NOT NULL,
  district_name_hindi TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for cached MGNREGA performance data
CREATE TABLE public.mgnrega_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  district_code TEXT NOT NULL REFERENCES public.districts(district_code),
  financial_year TEXT NOT NULL,
  data_type TEXT NOT NULL, -- 'current', 'historical', 'comparative'
  metric_name TEXT NOT NULL, -- 'employment_provided', 'budget_utilization', 'completion_rate', etc.
  metric_value NUMERIC,
  metric_unit TEXT,
  additional_data JSONB,
  cached_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours'),
  UNIQUE(district_code, financial_year, data_type, metric_name)
);

-- Create table for API cache metadata
CREATE TABLE public.api_cache_metadata (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  endpoint TEXT NOT NULL,
  last_success TIMESTAMP WITH TIME ZONE,
  last_failure TIMESTAMP WITH TIME ZONE,
  failure_count INTEGER DEFAULT 0,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(endpoint)
);

-- Enable Row Level Security
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mgnrega_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_cache_metadata ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (no authentication required for viewing data)
CREATE POLICY "Districts are viewable by everyone" 
ON public.districts 
FOR SELECT 
USING (true);

CREATE POLICY "MGNREGA data is viewable by everyone" 
ON public.mgnrega_data 
FOR SELECT 
USING (true);

CREATE POLICY "API cache metadata is viewable by everyone" 
ON public.api_cache_metadata 
FOR SELECT 
USING (true);

-- Create indexes for better performance
CREATE INDEX idx_mgnrega_data_district ON public.mgnrega_data(district_code);
CREATE INDEX idx_mgnrega_data_year ON public.mgnrega_data(financial_year);
CREATE INDEX idx_mgnrega_data_expires ON public.mgnrega_data(expires_at);

-- Create function to clean up expired cache
CREATE OR REPLACE FUNCTION public.cleanup_expired_cache()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM public.mgnrega_data WHERE expires_at < now();
END;
$$;

-- Insert Tamil Nadu districts
INSERT INTO public.districts (state_code, state_name, district_code, district_name, district_name_hindi) VALUES
('33', 'Tamil Nadu', '3301', 'Ariyalur', 'अरियालुर'),
('33', 'Tamil Nadu', '3302', 'Chennai', 'चेन्नई'),
('33', 'Tamil Nadu', '3303', 'Coimbatore', 'कोयम्बटूर'),
('33', 'Tamil Nadu', '3304', 'Cuddalore', 'कड्डलोर'),
('33', 'Tamil Nadu', '3305', 'Dharmapuri', 'धर्मपुरी'),
('33', 'Tamil Nadu', '3306', 'Dindigul', 'डिंडीगुल'),
('33', 'Tamil Nadu', '3307', 'Erode', 'ईरोड'),
('33', 'Tamil Nadu', '3308', 'Kanchipuram', 'कांचीपुरम'),
('33', 'Tamil Nadu', '3309', 'Kanyakumari', 'कन्याकुमारी'),
('33', 'Tamil Nadu', '3310', 'Karur', 'करूर'),
('33', 'Tamil Nadu', '3311', 'Krishnagiri', 'कृष्णागिरी'),
('33', 'Tamil Nadu', '3312', 'Madurai', 'मदुरै'),
('33', 'Tamil Nadu', '3313', 'Nagapattinam', 'नागपट्टिनम'),
('33', 'Tamil Nadu', '3314', 'Namakkal', 'नामक्कल'),
('33', 'Tamil Nadu', '3315', 'Perambalur', 'पेरंबलूर'),
('33', 'Tamil Nadu', '3316', 'Pudukkottai', 'पुडुक्कोट्टई'),
('33', 'Tamil Nadu', '3317', 'Ramanathapuram', 'रामनाथपुरम'),
('33', 'Tamil Nadu', '3318', 'Salem', 'सेलम'),
('33', 'Tamil Nadu', '3319', 'Sivaganga', 'शिवगंगा'),
('33', 'Tamil Nadu', '3320', 'Thanjavur', 'तंजावुर'),
('33', 'Tamil Nadu', '3321', 'The Nilgiris', 'नीलगिरि'),
('33', 'Tamil Nadu', '3322', 'Theni', 'थेनी'),
('33', 'Tamil Nadu', '3323', 'Thoothukudi', 'तूतुकुडी'),
('33', 'Tamil Nadu', '3324', 'Tiruchirappalli', 'तिरुचिरापल्ली'),
('33', 'Tamil Nadu', '3325', 'Tirunelveli', 'तिरुनेलवेली'),
('33', 'Tamil Nadu', '3326', 'Tiruppur', 'तिरुपुर'),
('33', 'Tamil Nadu', '3327', 'Tiruvallur', 'तिरुवल्लुर'),
('33', 'Tamil Nadu', '3328', 'Tiruvannamalai', 'तिरुवन्नामलाई'),
('33', 'Tamil Nadu', '3329', 'Tiruvarur', 'तिरुवरूर'),
('33', 'Tamil Nadu', '3330', 'Vellore', 'वेल्लोर'),
('33', 'Tamil Nadu', '3331', 'Villupuram', 'विल्लुपुरम'),
('33', 'Tamil Nadu', '3332', 'Virudhunagar', 'विरुधुनगर');