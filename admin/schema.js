/* What can be edited on each page, in the order it appears. */
window.SV_SCHEMA = (function () {
  var SEO = { title: 'Search and sharing', hint: 'How this page appears on Google and when the link is shared.', fields: [
    { k: 'seo_title', label: 'Page title (browser tab and Google)', type: 'text', max: 70 },
    { k: 'seo_description', label: 'Short description for Google', type: 'textarea', max: 160 }
  ] };
  var PLATFORMS = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['facebook', 'Facebook'], ['linkedin', 'LinkedIn'], ['whatsapp', 'WhatsApp']];

  return [
    { key: 'home', label: 'Home', path: '/', sections: [
      { title: 'Top of the page', anchor: '.hero', fields: [
        { k: 'hero_kicker', label: 'Small line above the headline', type: 'text' },
        { k: 'hero_title', label: 'Headline', type: 'textarea', rows: 3, hint: 'Each line here becomes a line on the page.', required: true },
        { k: 'hero_text', label: 'Intro sentence', type: 'rich' },
        { k: 'hero_button', label: 'Red button (goes to Contact)', type: 'text' },
        { k: 'hero_button2', label: 'Outline button (goes to About us)', type: 'text' }
      ] },
      { title: 'Guinness World Record', anchor: '#record', toggle: 'record_show', fields: [
        { k: 'record_image', label: 'Background photo', type: 'image', altKey: 'record_image_alt' },
        { k: 'record_image_alt', label: 'Describe the photo (for screen readers and Google)', type: 'text' },
        { k: 'record_location', label: 'Corner label', type: 'text' },
        { k: 'record_number', label: 'Big number', type: 'text' },
        { k: 'record_caption', label: 'Caption under the number', type: 'text' },
        { k: 'record_kicker', label: 'Red tag', type: 'text' },
        { k: 'record_title', label: 'Heading', type: 'text' },
        { k: 'record_text', label: 'Text', type: 'rich', rows: 5 },
        { k: 'record_link_label', label: 'Link text', type: 'text' },
        { k: 'record_link_url', label: 'Link address', type: 'url' }
      ] },
      { title: 'Our work (film posters)', anchor: '#work', toggle: 'work_show', fields: [
        { k: 'work_kicker', label: 'Small label', type: 'text' },
        { k: 'work_title', label: 'Heading', type: 'text' },
        { k: 'films', label: 'Films', type: 'list', itemName: 'film', titleKey: 'title', thumbKey: 'image',
          hint: 'Shown two per row, in this order. Posters are shown whole, never cropped.',
          item: [
            { k: 'image', label: 'Poster', type: 'image', ratioKey: 'ratio' },
            { k: 'title', label: 'Title', type: 'text', required: true },
            { k: 'type', label: 'Type (e.g. Feature film)', type: 'text' }
          ], blank: { title: '', type: 'Feature film', image: '', ratio: 0.7 } }
      ] },
      { title: 'Our services strip', anchor: '.svc-links', toggle: 'services_show', hint: 'The service names come from the What we do page.', fields: [
        { k: 'services_kicker', label: 'Small label', type: 'text' },
        { k: 'services_title', label: 'Heading', type: 'text' }
      ] },
      { title: 'Studio leasing and contact panels', anchor: '.duo', toggle: 'panels_show', fields: [
        { k: 'lease_kicker', label: 'Dark panel: small label', type: 'text' },
        { k: 'lease_title', label: 'Dark panel: heading', type: 'text' },
        { k: 'lease_text', label: 'Dark panel: text', type: 'rich', rows: 2 },
        { k: 'lease_button', label: 'Dark panel: button (goes to Studio leasing)', type: 'text' },
        { k: 'contact_kicker', label: 'Red panel: small label', type: 'text' },
        { k: 'contact_title', label: 'Red panel: heading', type: 'text' },
        { k: 'contact_text', label: 'Red panel: text', type: 'rich', rows: 2 },
        { k: 'contact_button', label: 'Red panel: button (goes to Contact)', type: 'text' }
      ] },
      SEO
    ] },

    { key: 'what-we-do', label: 'What we do', path: '/what-we-do/', sections: [
      { title: 'Top of the page', anchor: '.page-head', fields: [
        { k: 'title', label: 'Page heading', type: 'text', required: true },
        { k: 'intro', label: 'Intro', type: 'rich' }
      ] },
      { title: 'Services', anchor: '.grid', hint: 'These names also appear on the homepage.', fields: [
        { k: 'services', label: 'Services', type: 'list', itemName: 'service', titleKey: 'title',
          item: [
            { k: 'title', label: 'Name', type: 'text', required: true },
            { k: 'text', label: 'Description', type: 'rich', rows: 3 },
            { k: 'link_label', label: 'Optional link text', type: 'text' },
            { k: 'link_url', label: 'Optional link address', type: 'url', hint: 'e.g. /book/ or a full web address' }
          ], blank: { title: '', text: '' } }
      ] },
      { title: 'Our process', anchor: '.band', fields: [
        { k: 'process_kicker', label: 'Small label', type: 'text' },
        { k: 'process_title', label: 'Heading', type: 'text' },
        { k: 'steps', label: 'Steps', type: 'list', itemName: 'step', titleKey: 'title',
          item: [{ k: 'title', label: 'Step name', type: 'text' }, { k: 'text', label: 'Description', type: 'rich', rows: 2 }],
          blank: { title: '', text: '' } },
        { k: 'process_button', label: 'Button (goes to Contact)', type: 'text' }
      ] },
      SEO
    ] },

    { key: 'about-us', label: 'About us', path: '/about-us/', sections: [
      { title: 'Top of the page', anchor: '.page-head', fields: [
        { k: 'title', label: 'Page heading', type: 'text', required: true },
        { k: 'intro', label: 'Intro', type: 'rich' }
      ] },
      { title: 'Our story', anchor: '.split', fields: [
        { k: 'heading', label: 'Heading', type: 'text' },
        { k: 'body', label: 'Text', type: 'rich', rows: 12, hint: 'Leave an empty line between paragraphs.' }
      ] },
      { title: 'Values', anchor: '.values', fields: [
        { k: 'values', label: 'Values', type: 'list', itemName: 'value', titleKey: 'title',
          item: [{ k: 'title', label: 'Value', type: 'text' }, { k: 'text', label: 'One line', type: 'text' }],
          blank: { title: '', text: '' } }
      ] },
      SEO
    ] },

    { key: 'book', label: 'Studio leasing', path: '/book/', sections: [
      { title: 'Top of the page', anchor: '.page-head', fields: [
        { k: 'kicker', label: 'Small label', type: 'text' },
        { k: 'title', label: 'Page heading', type: 'text', required: true },
        { k: 'intro', label: 'Intro', type: 'rich', rows: 4 }
      ] },
      { title: 'How booking works', anchor: '.steps', hint: 'The booking app address is under Site-wide.', fields: [
        { k: 'steps_title', label: 'Heading', type: 'text' },
        { k: 'steps', label: 'Steps', type: 'list', itemName: 'step', titleKey: 'title',
          item: [{ k: 'title', label: 'Step name', type: 'text' }, { k: 'text', label: 'Description', type: 'rich', rows: 2 }],
          blank: { title: '', text: '' } },
        { k: 'policy', label: 'Reschedule policy box', type: 'rich', rows: 3 }
      ] },
      SEO
    ] },

    { key: 'updates', label: 'News page', path: '/news/', note: 'Headings and Instagram settings for the News page. Articles are written in the News desk.', sections: [
      { title: 'Top of the page', anchor: '.masthead', fields: [
        { k: 'news_heading', label: 'Masthead', type: 'text', required: true },
        { k: 'intro', label: 'Line under the masthead', type: 'rich' },
        { k: 'byline_default', label: 'Byline when an article has none', type: 'text' },
        { k: 'carousel_heading', label: 'Carousel heading', type: 'text', hint: 'Leave empty for "More from Switch".' }
      ] },
      { title: 'Instagram section', anchor: '#feed', fields: [
        { k: 'ig_heading', label: 'Heading', type: 'text' },
        { k: 'follow_button', label: 'Follow button text', type: 'text' },
        { k: 'instagram_url', label: 'Instagram profile link', type: 'url' },
        { k: 'more_button', label: 'Button under the posts', type: 'text' }
      ] },
      { title: 'Instagram feed connection', anchor: '#feed', fields: [
        { k: 'feed_url', label: 'Behold feed link', type: 'url', hint: 'From behold.so: Feeds → your feed → JSON → copy the link (starts with https://feeds.behold.so/).' },
        { k: '_feed_status', label: 'Feed status', type: 'feedstatus' }
      ] },
      SEO
    ] },

    { key: 'contact', label: 'Contact', path: '/contact/', sections: [
      { title: 'Top of the page', anchor: '.page-head', fields: [
        { k: 'title', label: 'Page heading', type: 'text', required: true },
        { k: 'intro', label: 'Intro', type: 'rich' }
      ] },
      { title: 'Contact form', anchor: '.form', hint: 'Address and email come from Site-wide.', fields: [
        { k: 'form_services', label: '"Service needed" options', type: 'list', itemName: 'option', titleKey: 'name', compact: true,
          item: [{ k: 'name', label: 'Option', type: 'text' }], blank: { name: '' } },
        { k: 'form_button', label: 'Send button', type: 'text' },
        { k: 'form_note', label: 'Note under the form', type: 'text' }
      ] },
      { title: 'After someone sends a message', previewPath: '/contact/thanks/', fields: [
        { k: 'thanks_title', label: 'Thank-you heading', type: 'text' },
        { k: 'thanks_text', label: 'Thank-you text', type: 'rich', rows: 2 }
      ] },
      SEO
    ] },

    { key: 'privacy', label: 'Privacy policy', path: '/privacy-policy/', sections: [
      { title: 'Top of the page', anchor: '.page-head', fields: [
        { k: 'title', label: 'Page heading', type: 'text', required: true },
        { k: 'intro', label: 'Intro', type: 'rich', rows: 2 },
        { k: 'updated', label: '"Last updated" date', type: 'text', hint: 'Change this whenever you change the policy, e.g. 17 December 2026.' }
      ] },
      { title: 'The policy', anchor: '.legal', fields: [
        { k: 'body', label: 'Policy text', type: 'rich', rows: 22,
          hint: 'Leave a blank line between paragraphs. Start a line with "## " for a heading and "- " for a list item. {email} and {address} fill in from Site-wide.' }
      ] },
      SEO
    ] },

    { key: 'global', label: 'Site-wide', path: '/', note: 'Used on every page: header, menu, footer and Contact.', sections: [
      { title: 'Contact details', anchor: '.site-footer', fields: [
        { k: 'email', label: 'Email address', type: 'text', required: true },
        { k: 'address', label: 'Office address', type: 'text' },
        { k: 'header_button', label: 'Header button text', type: 'text' },
        { k: 'menu_email_label', label: 'Menu line above the email', type: 'text' }
      ] },
      { title: 'Social links (footer)', anchor: '.site-footer', fields: [
        { k: 'socials', label: 'Accounts', type: 'list', itemName: 'account', titleKey: 'platform', titleMap: PLATFORMS,
          item: [{ k: 'platform', label: 'Platform', type: 'select', options: PLATFORMS }, { k: 'url', label: 'Link', type: 'url' }],
          blank: { platform: 'instagram', url: '' } }
      ] },
      { title: 'Studio booking', fields: [
        { k: 'booking_url', label: 'Booking app address', type: 'url', hint: 'Shown inside the Studio leasing page.' }
      ] },
      { title: 'Newsletter sign-up (footer)', anchor: '.news-signup', toggle: 'newsletter_show', hint: 'See who signed up under Subscribers.', fields: [
        { k: 'newsletter_heading', label: 'Heading', type: 'text', required: true },
        { k: 'newsletter_text', label: 'Line under the heading', type: 'text' },
        { k: 'newsletter_button', label: 'Button text', type: 'text' },
        { k: 'newsletter_note', label: 'Small print under the box', type: 'rich', rows: 2, hint: 'Keep the link to the Privacy Policy.' }
      ] },
      { title: 'Footer', anchor: '.site-footer', fields: [
        { k: 'copyright', label: 'Copyright line', type: 'text' }
      ] }
    ] }
  ];
})();
