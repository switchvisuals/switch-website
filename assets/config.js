// Where the editable website content lives (Supabase project "switch-tracker").
// The publishable key is safe to expose: it can only read public content; editing needs an editor login.
window.SV_CONFIG = {
  supabaseUrl: 'https://bjqwzrslpeshezexfild.supabase.co',
  supabaseKey: 'sb_publishable_EFdgpWTvK9YvXKIG4nG0hQ_wiFV4cIF',
  bucket: 'site-media',
  // Zoho Campaigns sign-up form ("Switch Visual Production" list). Footer sign-ups are also sent here.
  zoho: {
    action: 'https://zgnp-zngp.maillist-manage.com/weboptin.zc',
    fields: {
      submitType: 'optinCustomView', emailReportId: '', formType: 'QuickForm', zx: '138cd6367', zcvers: '3.0',
      oldListIds: '', mode: 'OptinCreateView', zcld: '11831edce0ca1c400', zctd: '11831edce0ca17f71',
      zc_trackCode: 'ZCFORMVIEW', zc_formIx: '3zd16ab605735389e0bec4476df4c1a45754f2dda4e8fe9b143216bbe26508de37'
    }
  }
};
