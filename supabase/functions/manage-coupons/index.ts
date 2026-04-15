import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Coupon templates that rotate - system generates these automatically
const couponTemplates = [
  // India
  { code_prefix: 'ZOMATO', brand: 'Zomato', description: '₹100 Off on ₹400+ orders', discount_type: 'fixed', discount_value: 100, min_order_value: 400, max_uses: 50, per_user_limit: 1 },
  { code_prefix: 'SWIGGY', brand: 'Swiggy', description: '₹150 Off on ₹500+ orders', discount_type: 'fixed', discount_value: 150, min_order_value: 500, max_uses: 30, per_user_limit: 1 },
  { code_prefix: 'FLIP', brand: 'Flipkart', description: '₹200 Off on ₹1000+ purchase', discount_type: 'fixed', discount_value: 200, min_order_value: 1000, max_uses: 25, per_user_limit: 1 },
  { code_prefix: 'AMZN', brand: 'Amazon', description: '₹300 Off on ₹1500+ order', discount_type: 'fixed', discount_value: 300, min_order_value: 1500, max_uses: 20, per_user_limit: 1 },
  { code_prefix: 'MYNTRA', brand: 'Myntra', description: '₹250 Off on ₹1200+ fashion', discount_type: 'fixed', discount_value: 250, min_order_value: 1200, max_uses: 25, per_user_limit: 1 },
  { code_prefix: 'UBER', brand: 'Uber', description: '₹100 Off on rides', discount_type: 'fixed', discount_value: 100, min_order_value: 0, max_uses: 40, per_user_limit: 1 },
  { code_prefix: 'BMS', brand: 'BookMyShow', description: '₹150 Off on movie tickets', discount_type: 'fixed', discount_value: 150, min_order_value: 0, max_uses: 30, per_user_limit: 1 },
  // Global
  { code_prefix: 'SPOT', brand: 'Spotify', description: '1 Month Premium Free', discount_type: 'percentage', discount_value: 100, min_order_value: 0, max_uses: 10, per_user_limit: 1 },
  { code_prefix: 'DDASH', brand: 'DoorDash', description: '$5 Off on $20+ order', discount_type: 'fixed', discount_value: 5, min_order_value: 20, max_uses: 30, per_user_limit: 1 },
  { code_prefix: 'TGTUS', brand: 'Target', description: '$15 Off on $75+ purchase', discount_type: 'fixed', discount_value: 15, min_order_value: 75, max_uses: 20, per_user_limit: 1 },
  { code_prefix: 'NFLX', brand: 'Netflix', description: '1 Month Standard Free', discount_type: 'percentage', discount_value: 100, min_order_value: 0, max_uses: 5, per_user_limit: 1 },
  { code_prefix: 'ASOS', brand: 'ASOS', description: '£15 Off on £60+ fashion', discount_type: 'fixed', discount_value: 15, min_order_value: 60, max_uses: 20, per_user_limit: 1 },
  { code_prefix: 'SBUX', brand: 'Starbucks', description: '$5 Gift Credit', discount_type: 'fixed', discount_value: 5, min_order_value: 0, max_uses: 40, per_user_limit: 1 },
]

function generateCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let suffix = ''
  for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)]
  return `${prefix}${suffix}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, serviceKey)

    // 1. Expire old coupons (past expires_at)
    const { data: expired } = await supabase
      .from('coupons')
      .update({ is_active: false })
      .lt('expires_at', new Date().toISOString())
      .eq('is_active', true)
      .select('id')

    console.log(`Expired ${expired?.length || 0} coupons`)

    // 2. Deactivate coupons that hit max_uses
    const { data: maxedOut } = await supabase
      .from('coupons')
      .select('id, times_used, max_uses')
      .eq('is_active', true)
      .not('max_uses', 'is', null)

    for (const c of maxedOut || []) {
      if (c.times_used >= c.max_uses) {
        await supabase.from('coupons').update({ is_active: false }).eq('id', c.id)
      }
    }

    // 3. Check how many active coupons exist
    const { count } = await supabase
      .from('coupons')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)

    const activeCount = count || 0
    console.log(`Active coupons: ${activeCount}`)

    // 4. If less than 8 active, generate new ones
    if (activeCount < 8) {
      const needed = 8 - activeCount
      // Pick random templates
      const shuffled = [...couponTemplates].sort(() => Math.random() - 0.5)
      const toCreate = shuffled.slice(0, needed)

      // Use a system admin user or the first admin
      const { data: adminRole } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin')
        .limit(1)
        .single()

      const adminId = adminRole?.user_id

      if (adminId) {
        for (const tmpl of toCreate) {
          const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days from now
          const code = generateCode(tmpl.code_prefix)

          await supabase.from('coupons').insert({
            code,
            description: `${tmpl.brand}: ${tmpl.description}`,
            discount_type: tmpl.discount_type,
            discount_value: tmpl.discount_value,
            min_order_value: tmpl.min_order_value,
            max_uses: tmpl.max_uses,
            per_user_limit: tmpl.per_user_limit,
            expires_at: expiresAt,
            created_by: adminId,
            is_active: true,
          })

          console.log(`Created coupon: ${code} for ${tmpl.brand}`)
        }
      } else {
        console.log('No admin user found, skipping coupon creation')
      }
    }

    return new Response(
      JSON.stringify({ success: true, expired: expired?.length || 0, active: activeCount }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error managing coupons:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
