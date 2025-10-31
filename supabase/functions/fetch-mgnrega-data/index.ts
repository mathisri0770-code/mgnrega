import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DATA_GOV_API_BASE = "https://api.data.gov.in";
const API_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { districtCode, forceRefresh } = await req.json();
    
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const { data: cachedData, error: cacheError } = await supabaseClient
        .from('mgnrega_data')
        .select('*')
        .eq('district_code', districtCode)
        .gt('expires_at', new Date().toISOString());

      if (cachedData && cachedData.length > 0) {
        console.log('Returning cached data for district:', districtCode);
        return new Response(
          JSON.stringify({ data: cachedData, source: 'cache' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Fetch from API with retry logic
    let apiData: any = null;
    let apiError: any = null;
    const maxRetries = 3;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        console.log(`Attempting API call (attempt ${attempt + 1}/${maxRetries})...`);
        
        const apiUrl = `${DATA_GOV_API_BASE}/resource/4c262a70-085a-4eec-869c-212da411cb2a?api-key=${API_KEY}&filters[district_code]=${districtCode}&limit=100`;
        
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        });

        if (response.ok) {
          apiData = await response.json();
          
          // Update API health status
          await supabaseClient
            .from('api_cache_metadata')
            .upsert({
              endpoint: 'data_gov_mgnrega',
              last_success: new Date().toISOString(),
              failure_count: 0,
              is_available: true,
            });
          
          break; // Success, exit retry loop
        } else {
          throw new Error(`API returned status ${response.status}`);
        }
      } catch (error) {
        apiError = error;
        console.error(`API call failed (attempt ${attempt + 1}):`, error);
        
        if (attempt < maxRetries - 1) {
          // Wait before retry (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
        }
      }
    }

    // If API failed, try to return stale cache
    if (!apiData) {
      console.log('API failed, attempting to use stale cache...');
      
      const { data: staleCache } = await supabaseClient
        .from('mgnrega_data')
        .select('*')
        .eq('district_code', districtCode)
        .order('cached_at', { ascending: false })
        .limit(20);

      if (staleCache && staleCache.length > 0) {
        // Update failure count
        await supabaseClient
          .from('api_cache_metadata')
          .upsert({
            endpoint: 'data_gov_mgnrega',
            last_failure: new Date().toISOString(),
            failure_count: 1,
            is_available: false,
          });

        return new Response(
          JSON.stringify({ 
            data: staleCache, 
            source: 'stale_cache',
            warning: 'Using cached data due to API unavailability'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // No cache available at all
      return new Response(
        JSON.stringify({ 
          error: 'Unable to fetch data and no cache available',
          details: apiError?.message 
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Process and cache the API data
    const records = apiData.records || [];
    const financialYear = '2024-25';
    
    // Calculate metrics from API data
    const metricsToCache = [];
    
    // Example metrics (adapt based on actual API response structure)
    if (records.length > 0) {
      const totalEmployment = records.reduce((sum: number, r: any) => 
        sum + (parseFloat(r.persondays_generated) || 0), 0);
      const totalBudget = records.reduce((sum: number, r: any) => 
        sum + (parseFloat(r.approved_labour_budget) || 0), 0);
      const totalExpenditure = records.reduce((sum: number, r: any) => 
        sum + (parseFloat(r.total_exp) || 0), 0);
      const completedWorks = records.filter((r: any) => r.work_status === 'Completed').length;
      const totalWorks = records.length;

      metricsToCache.push(
        {
          district_code: districtCode,
          financial_year: financialYear,
          data_type: 'current',
          metric_name: 'employment_provided',
          metric_value: totalEmployment,
          metric_unit: 'person-days',
          additional_data: { records_count: records.length }
        },
        {
          district_code: districtCode,
          financial_year: financialYear,
          data_type: 'current',
          metric_name: 'budget_utilization',
          metric_value: totalBudget > 0 ? (totalExpenditure / totalBudget * 100) : 0,
          metric_unit: 'percentage',
          additional_data: { total_budget: totalBudget, total_expenditure: totalExpenditure }
        },
        {
          district_code: districtCode,
          financial_year: financialYear,
          data_type: 'current',
          metric_name: 'completion_rate',
          metric_value: totalWorks > 0 ? (completedWorks / totalWorks * 100) : 0,
          metric_unit: 'percentage',
          additional_data: { completed_works: completedWorks, total_works: totalWorks }
        }
      );
    }

    // Cache the metrics
    if (metricsToCache.length > 0) {
      const { error: cacheError } = await supabaseClient
        .from('mgnrega_data')
        .upsert(metricsToCache, { 
          onConflict: 'district_code,financial_year,data_type,metric_name',
          ignoreDuplicates: false 
        });

      if (cacheError) {
        console.error('Error caching data:', cacheError);
      } else {
        console.log('Successfully cached data for district:', districtCode);
      }
    }

    return new Response(
      JSON.stringify({ data: metricsToCache, source: 'api', raw_records: records.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in fetch-mgnrega-data function:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});