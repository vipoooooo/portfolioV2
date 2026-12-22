/* All portfolio content lives here. The AI reads the same text. */
const PROJECTS = {
  smartnas: {
    name: 'SmartNas 4.0', meta: 'Shipped 2025', cls: 'c-smart', thumb: 'a/s-thumb.jpg',
    title: 'A telecom app that starts<br>with what you need',
    lead: 'A ground-up redesign of Smart Axiata’s app, for users of all ages.',
    facts: [['Role', 'Product designer'], ['Team', 'Customer Experience and Digital Touchpoint'], ['Timeline', 'Dec 2023 to Apr 2025']],
    ask: ['What did Viphou change in SmartNas?', 'What was hard about it?'],
    secs: [
      ['Overview', 'Why we rebuilt it', 'SmartNas 3.0 started as a modular, flexible app. Years of added products, plans and features made it drift from that structure. Inconsistencies grew, navigation got harder, and without a modern design system the app felt outdated and confusing.'],
      ['Feedback', 'What people told us', 'The same frustrations kept coming back in reviews.', { quotes: [['Buried', 'SmartNas used to be simple, but now everything feels buried.'], ['Too many steps', 'Just to top up or check data usage takes 3-4 screens.'], ['Not for everyone', 'My parents use Smart too, but they always ask me where to check their balance.']] }],
      ['New home', 'A home screen built around what matters', 'Balance, plans, benefits and shortcuts come first. They’re personalised, accessible and easy to understand at a glance.', { video: 'a/smart.mp4', poster: 'a/smart.jpg', cap: 'A walk through the new app' }],
      ['Screens', 'One system, every corner of the app', 'The new design supports the full range of the business, from home internet to loyalty rewards, without feeling like separate apps.', { shots: [[1, 'Home'], [5, 'Home Internet'], [7, 'SmartVIP'], [10, 'History'], [11, 'Service detail'], [12, 'Games'], [9, 'Find a shop'], [15, 'iOS widget']] }],
      ['Looking back', 'What stayed with me', 'It took months of user research, design iteration, internal reviews and usability testing. This project reinforced my belief that research and iteration are what make a complex app feel simple.']]
  },
  eccc: {
    name: 'ECCC website', meta: 'Web design 2023', cls: 'c-eccc', thumb: 'a/eccc.jpg',
    title: 'A tribunal’s record, open to everyone',
    lead: 'A living historical archive for the Extraordinary Chambers in the Courts of Cambodia.',
    facts: [['Role', 'Web designer at Melon Rouge Agency'], ['Team', 'Two UX/UI designers and one brand designer'], ['Timeline', 'Jul to Nov 2023']],
    ask: ['What was Viphou’s role on the ECCC website?', 'How did Viphou handle such a sensitive subject?'],
    secs: [
      ['Overview', 'Joining halfway through', 'The brand identity and visual direction were already final when I joined. My job was to turn them into a working, interactive website that respected the weight of the content and stayed accessible to the public.', { img: 'a/eccc.jpg', alt: 'The ECCC home page on a laptop' }],
      ['My part', 'From vision to web', 'I designed the interface components, refined the interactions, and structured pages for archives, documents and non-linear storytelling. I worked closely with the brand director and the developers to keep the tone right and the history precise.'],
      ['Stories', 'Three stories, told with care', 'The history is told as three interactive stories, alongside pages for cases, documents and archives.', { videos: [['a/e-khmerrouge', 'Who were the Khmer Rouge?'], ['a/e-3y8m20d', '3 years, 8 months, 20 days'], ['a/e-justice', 'Pursuit of justice']] }],
      ['Looking back', 'What stayed with me', 'This project challenged me to balance sensitivity with function. The website is a tool for education and remembrance, and I’m proud to have helped make those stories easier to reach.', { link: ['https://eccc.gov.kh/en', 'Visit eccc.gov.kh'] }]]
  },
  filelog: {
    name: 'Filelog', meta: 'Concept 2023', cls: 'c-file', thumb: 'a/final.jpg',
    title: 'Every document, in one place',
    lead: 'A file system concept for the Ministry of Economy and Finance, designed during my internship.',
    facts: [['Role', 'Web designer and developer'], ['Team', 'Just me'], ['Timeline', 'Jan to Jun 2023']],
    ask: ['What problem does Filelog solve?', 'Was Filelog ever built?'],
    secs: [
      ['Overview', 'A desk full of paper', 'Every document in the office went through one assistant, who tracked who sent it, when it arrived and where it went next. That meant scans in Google Drive, originals in folders and a log typed by hand in Google Sheets.'],
      ['Idea', 'One place to send, sign and track', 'The process was slow, easy to get wrong and overwhelming. I proposed one digital system for storage, approvals and tracking, designed to grow across departments.', { img: 'a/f-final.jpg', alt: 'Filelog on a tablet and a phone' }],
      ['Components', 'Building the parts first', 'I designed a full component library, from sidebars to status badges, so every screen would speak the same language.', { img: 'a/f-comp.jpg', alt: 'The Filelog component library' }],
      ['Screens', 'Every size, planned', 'Each screen was designed for desktop, tablet and phone.', { img: 'a/f-screens.jpg', alt: 'Filelog screens at each breakpoint' }],
      ['Looking back', 'What stayed with me', 'My six-month internship ended before Filelog could be developed. I left the next intern the research and a complete blueprint to build from. It taught me to look for the slow, manual work that people have stopped noticing.']]
  }
};
const ORDER = ['smartnas', 'eccc', 'filelog'];
const JOBS = [['Now', 'ABA Bank', 'Product designer'], ['Dec 2023 to Apr 2025', 'Smart Axiata', 'Product designer'], ['Jul to Nov 2023', 'Melon Rouge Agency', 'Web designer'], ['Jan to Jun 2023', 'Ministry of Economy and Finance', 'Designer and developer, internship']];
/* Written answers for the suggested questions: instant, free, always accurate */
const ANSWERS = {
  'Which project should I see first?': ['Start with SmartNas 4.0. It’s Viphou’s biggest project: a full redesign of a telecom app, from research to release.', ['smartnas'], ['What did Viphou change in SmartNas?', 'What else has Viphou worked on?']],
  'What else has Viphou worked on?': ['Three main projects so far: a telecom app, a tribunal’s public archive and a filing system for a ministry.', ['smartnas', 'eccc', 'filelog'], ['How does Viphou work?', 'Does Viphou code too?']],
  'How does Viphou work?': ['Viphou starts by finding where people get stuck, then tests and refines. On SmartNas that meant months of user research, design rounds and usability testing. On Filelog it began with watching how one office tracked its paper.', ['smartnas', 'filelog'], ['What was hard about it?', 'Does Viphou code too?']],
  'Does Viphou code too?': ['Yes. Viphou was both designer and developer on Filelog.', ['filelog'], ['Was Filelog ever built?', 'How can I contact Viphou?']],
  'How can I contact Viphou?': ['Email is best: vipoopoopoo@gmail.com. You can also reach out on Telegram at t.me/viph0u, or on LinkedIn.', [], ['Which project should I see first?']],
  'What did Viphou change in SmartNas?': ['The home screen now starts with what each person needs: balance, plans, benefits and shortcuts. Behind it is one consistent system, so home internet, loyalty and history all feel like the same app.', ['smartnas'], ['What was hard about it?', 'How does Viphou work?']],
  'What was hard about it?': ['Making a very complex business feel simple. SmartNas carries many products and plans, and it has to work for all ages. Months of research, reviews and usability testing went into that.', ['smartnas'], ['What else has Viphou worked on?', 'How can I contact Viphou?']],
  'What was Viphou’s role on the ECCC website?': ['Viphou was a web designer at Melon Rouge Agency and joined after the visual direction was set, then designed the components, refined the interactions and structured the archive and story pages.', ['eccc'], ['How did Viphou handle such a sensitive subject?']],
  'How did Viphou handle such a sensitive subject?': ['With restraint. Viphou worked closely with the brand director to keep the tone right, and made the history clear and precise instead of dramatic.', ['eccc'], ['What was Viphou’s role on the ECCC website?', 'What else has Viphou worked on?']],
  'What problem does Filelog solve?': ['Documents at a ministry office were tracked by hand, across paper, Google Drive and Sheets. Filelog puts sending, signing and tracking in one place.', ['filelog'], ['Was Filelog ever built?', 'Does Viphou code too?']],
  'Was Filelog ever built?': ['Not fully. The internship ended before development, so Viphou handed over the research and a complete blueprint.', ['filelog'], ['What else has Viphou worked on?', 'How can I contact Viphou?']]
};
