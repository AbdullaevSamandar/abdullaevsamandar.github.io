// ============================================
// config.js: Supabase sozlamalari
// ============================================
// Bu ikki qiymatni Supabase saytidan olasiz:
// Project Settings -> API (yoki "Connect" tugmasi)
//
// MUHIM XAVFSIZLIK QOIDASI:
// - Bu yerga faqat "anon" / "publishable" kalitni qo'yish mumkin. U ochiq bo'lishi uchun yaratilgan,
//   himoyani bazadagi qoidalar (Row Level Security) qiladi.
// - "service_role" yoki "secret" kalitni HECH QACHON bu yerga yoki boshqa faylga yozmang!
//   U bilan har kim butun bazangizni o'chirib yuborishi mumkin.

const SUPABASE_URL = "https://vvlugouumaiwvsxvilxc.supabase.co";  // loyihangiz manzili
const SUPABASE_ANON_KEY = "sb_publishable_q7d1gbnXnMw1SrSfwK06dA_C592Z_FL";  // ochiq (publishable) kalit
