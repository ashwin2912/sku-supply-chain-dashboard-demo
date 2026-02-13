import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { supplierId } = await req.json()
    
    if (!supplierId) {
      return new Response(
        JSON.stringify({ error: 'Supplier ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Starting document collection for supplier: ${supplierId}`)

    // Get supplier info
    const { data: supplier, error: supplierError } = await supabaseClient
      .from('profiles')
      .select('company_name')
      .eq('user_id', supplierId)
      .single()

    if (supplierError) {
      console.error('Error fetching supplier:', supplierError)
      return new Response(
        JSON.stringify({ error: 'Supplier not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const companyName = supplier.company_name || 'Unknown Company'
    
    // Define all document tables and their document fields
    const documentTables = [
      { table: 'company_profile_legal', fields: ['incorporation_docs', 'articles_docs', 'licenses_docs'] },
      { table: 'financial_tax_details', fields: ['tax_residency_docs', 'withholding_tax_docs', 'financial_statements_docs', 'creditworthiness_docs'] },
      { table: 'ownership_disclosures', fields: ['ubo_docs', 'litigation_docs'] },
      { table: 'quality_operations', fields: ['quality_manual_docs', 'quality_certs_docs', 'test_reports_docs', 'ppap_docs', 'calibration_docs', 'certificates_origin_docs', 'industry_certs_docs', 'export_license_docs'] },
      { table: 'compliance_esg', fields: ['environmental_permits_docs', 'carbon_footprint_docs', 'safety_data_docs', 'worker_safety_docs', 'human_rights_docs', 'anti_bribery_docs', 'conflict_minerals_docs', 'csr_policies_docs', 'data_protection_docs'] },
      { table: 'insurance', fields: ['general_liability_docs', 'professional_indemnity_docs', 'cyber_liability_docs'] },
      { table: 'agreements_pricing', fields: ['pricing_docs', 'sla_docs', 'framework_docs', 'nda_docs'] }
    ]

    // Collect all document file paths
    const allDocuments: { filePath: string; categoryName: string }[] = []

    for (const { table, fields } of documentTables) {
      try {
        const { data, error } = await supabaseClient
          .from(table)
          .select(fields.join(','))
          .eq('user_id', supplierId)
          .single()

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
          console.error(`Error fetching ${table}:`, error)
          continue
        }

        if (data) {
          for (const field of fields) {
            const files = data[field as keyof typeof data]
            if (Array.isArray(files) && files.length > 0) {
              const categoryName = field.replace(/_docs$/, '').replace(/_/g, ' ')
              files.forEach((filePath: string) => {
                allDocuments.push({ filePath, categoryName })
              })
            }
          }
        }
      } catch (err) {
        console.error(`Error processing ${table}:`, err)
      }
    }

    if (allDocuments.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No documents found for this supplier' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Found ${allDocuments.length} documents for ${companyName}`)

    // Download all files and create zip
    const JSZip = (await import('https://esm.sh/jszip@3.10.1')).default
    const zip = new JSZip()

    let successCount = 0
    
    for (const { filePath, categoryName } of allDocuments) {
      try {
        const { data: fileData, error: downloadError } = await supabaseClient.storage
          .from('onboarding-documents')
          .download(filePath)

        if (downloadError) {
          console.error(`Failed to download ${filePath}:`, downloadError)
          continue
        }

        const fileName = filePath.split('/').pop() || 'unknown'
        const folderPath = `${categoryName}/${fileName}`
        
        // Add file to zip
        zip.file(folderPath, fileData)
        successCount++
        
      } catch (err) {
        console.error(`Error processing file ${filePath}:`, err)
      }
    }

    if (successCount === 0) {
      return new Response(
        JSON.stringify({ error: 'Failed to download any documents' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate zip file
    const zipBuffer = await zip.generateAsync({ type: 'arraybuffer' })
    const sanitizedCompanyName = companyName.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '_')
    const fileName = `${sanitizedCompanyName}_Documents.zip`

    console.log(`Generated zip file: ${fileName} with ${successCount} documents`)

    return new Response(zipBuffer, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': zipBuffer.byteLength.toString(),
      },
    })

  } catch (error) {
    console.error('Error in download-supplier-documents function:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})