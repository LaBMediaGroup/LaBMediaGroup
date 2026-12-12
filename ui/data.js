/* Everything the site shows, in one place: the films, the sites, the tools, and the look
   each subject gets when the page takes it on. Facts only from the projects themselves.
   The Ballcap shorts live on bcp.labmedia.work, not here. */
window.LAB = (() => {
  const yt = (id) => 'https://www.youtube.com/watch?v=' + id;

  // A look per subject. Every pair is checked for contrast (ink and dim on bg, AA).
  const themes = {
    studio:    { bg: '#0b0b0b', ink: '#f4f4f1', dim: '#a6a6a1', line: 'rgba(244,244,241,.16)', accent: '#f4f4f1', on: '#0b0b0b', display: "'Bebas Neue', Impact, sans-serif", weight: 400, style: 'normal', case: 'uppercase', track: '.01em' },
    moz:       { bg: '#ebe3d6', ink: '#2a231d', dim: '#5f5348', line: 'rgba(42,35,29,.18)', accent: '#9e3d1c', on: '#fbf6ee', display: "'Instrument Serif', Georgia, serif", weight: 400, style: 'italic', case: 'none', track: '-.02em' },
    brass:     { bg: '#f1cf2a', ink: '#14240f', dim: '#3c4a1c', line: 'rgba(20,36,15,.22)', accent: '#9a2608', on: '#fff7d6', display: "'Fraunces', Georgia, serif", weight: 900, style: 'normal', case: 'none', track: '-.03em' },
    sweetbabe: { bg: '#15130b', ink: '#f6f0d2', dim: '#bdb68f', line: 'rgba(246,240,210,.16)', accent: '#ded63d', on: '#15130b', display: "'Yellowtail', cursive", weight: 400, style: 'normal', case: 'none', track: '0' },
    lejuice:   { bg: '#dbe7dc', ink: '#173328', dim: '#3f5a4d', line: 'rgba(23,51,40,.18)', accent: '#9a3550', on: '#f7efe9', display: "'Fraunces', Georgia, serif", weight: 600, style: 'italic', case: 'none', track: '-.02em' },
    ballcap:   { bg: '#0e1013', ink: '#f2f2f0', dim: '#a9abae', line: 'rgba(242,242,240,.15)', accent: '#ff5a47', on: '#0e1013', display: "'Oswald', Impact, sans-serif", weight: 700, style: 'normal', case: 'uppercase', track: '.01em' },
    sideways:  { bg: '#f5efe2', ink: '#1d1b28', dim: '#55526a', line: 'rgba(29,27,40,.16)', accent: '#3c58cf', on: '#fffaf0', display: "'Caveat', cursive", weight: 700, style: 'normal', case: 'none', track: '0' },
    splitbone: { bg: '#1b130d', ink: '#f0e4cf', dim: '#bba98c', line: 'rgba(240,228,207,.15)', accent: '#e0703f', on: '#1b130d', display: "'Rye', Georgia, serif", weight: 400, style: 'normal', case: 'none', track: '0' },
    pandys:    { bg: '#1a0f24', ink: '#f6ecff', dim: '#bba8cf', line: 'rgba(246,236,255,.16)', accent: '#ff5fd2', on: '#1a0f24', display: "'Oswald', Impact, sans-serif", weight: 600, style: 'normal', case: 'uppercase', track: '.02em' },
  };

  const films = [
    { id: 'moz', kind: 'film', title: 'MOZ Interiors', type: 'Commercial', who: 'Client', year: '2024', runtime: '6:02', seconds: 362,
      subject: 'An interior design studio',
      line: 'A one-day brand film for a Detroit interior design studio, built around the spaces themselves.',
      body: ['MOZ Interiors is an interior design studio in Detroit. The film is built around the spaces themselves.',
             'We shot it in a single day, July 1, 2024, with a second camera from Larry Asmar, who also brought the shoot in.'],
      made: ['A 6-minute brand film', 'Shot in one day on location'],
      facts: [['Client', 'MOZ Interiors'], ['Shot', 'July 1, 2024, in one day'], ['Runtime', '6:02'], ['B-camera', 'Larry Asmar']],
      poster: '/assets/selected-work/moz-interior-v3.jpg', still: '/assets/selected-work/screen-moz.webp', clip: '/pond/film-clips/moz.mp4',
      full: '/pond/film-full/moz.mp4', watch: yt('HtF4L9RpkaU'), yt: 'HtF4L9RpkaU',
      gallery: ['/images/moz/moz-01.jpg', '/images/moz/moz-02.jpg', '/images/moz/moz-03.jpg', '/images/moz/moz-04.jpg', '/images/moz/moz-05.jpg', '/images/moz/moz-06.jpg'] },
    { id: 'brass', kind: 'film', title: 'Anthony Brass', type: 'Artist film', who: 'Artist', year: '2024', runtime: '10:01', seconds: 601,
      subject: 'A painter',
      line: 'A painter’s home studio, in his own words. Filmed in one day in Ferndale.',
      body: ['An artist portrait filmed in Anthony Brass’s home studio, where he talks about the work in his own words.',
             'Shot in one day, March 4, 2024, in natural light, with Larry Asmar on a second camera.'],
      made: ['A 10-minute artist portrait', 'One day, one location, natural light'],
      facts: [['Subject', 'Anthony Brass'], ['Shot', 'March 4, 2024, Ferndale'], ['Runtime', '10:01'], ['B-camera', 'Larry Asmar']],
      poster: '/assets/hero-v4/AnthonyBrass-Paintingclip.jpg', still: '/assets/selected-work/screen-brass.webp', clip: '/pond/film-clips/brass.mp4',
      full: '/pond/film-full/brass.mp4', watch: yt('CPvxM8GrCg8'), yt: 'CPvxM8GrCg8',
      gallery: ['/images/BrassShoot2-still.jpg', '/images/brass-bts/img_7679.jpg', '/images/brass-bts/img_7686.jpg', '/images/brass-bts/img_7691.jpg'] },
    { id: 'lejuice', kind: 'film', title: 'LéJuice', type: 'Commercial', who: 'Client', year: '2026', runtime: '1:00', seconds: 60,
      subject: 'A juice bar',
      line: 'A minute inside a Rochester juice bar the week before it opened.',
      body: ['LéJuice opened in downtown Rochester, Michigan, in a room MOZ Interiors designed. We filmed it the week before the doors opened.'],
      made: ['A 1-minute brand film', 'Shot before opening week', 'Edit by Bobby'],
      facts: [['Client', 'LéJuice, Rochester, MI'], ['Interior design', 'Lyzz, MOZ Interiors'], ['Crew', 'Bobby, Veda and Al'], ['Runtime', '1:00']],
      poster: '/assets/selected-work/lejuice-rochester.jpg', still: '/assets/selected-work/screen-lejuice.webp', clip: '/pond/film-clips/lejuice.mp4',
      full: '/pond/film-full/lejuice.mp4', watch: '/pond/film-full/lejuice.mp4',
      gallery: ['/images/lejuice/lejuice-01.jpg', '/images/lejuice/lejuice-02.jpg', '/images/lejuice/lejuice-03.jpg', '/images/lejuice/lejuice-04.jpg'] },
    { id: 'pandys', kind: 'film', title: 'The Pandys', type: 'Music video', who: 'Band', year: '2024', runtime: null, seconds: 240,
      subject: 'A band',
      line: 'A live-session music video built around raw rehearsal energy and minimal interference.',
      body: ['The Pandys in their rehearsal room, playing it live. The camera stays out of the way so the band sounds and looks like itself.'],
      made: ['A live-session music video', 'Filmed January 2024'],
      facts: [['Band', 'The Pandys'], ['Shot', 'January 2024'], ['Watch', 'On YouTube']],
      poster: '/images/pandys-still.jpg', still: '/images/pandys-still.jpg', clip: '/assets/hero-v5/ThePandys-Clip.mp4',
      full: null, watch: yt('ZXYtZmIRiRI'), yt: 'ZXYtZmIRiRI', gallery: [] },
  ];

  const sites = [
    { id: 'sweetbabe', kind: 'site', title: 'Sweet Babe', type: 'Website', who: 'Client', year: '2026',
      subject: 'A live acoustic act',
      line: 'Booking for Kyle Keaser’s live act. Venues drop the needle, hear him, and send a date in a few taps.',
      body: ['Kyle plays bars and coffee houses around Metro Detroit. The site is a record player: drop the needle and you hear him live, then book him without leaving the page.',
             'The rooms he plays are on the site as their real signs, and fans can leave an email to hear when the next show goes up.'],
      made: ['A record you can scratch, playing Kyle live', 'A booking form that emails Kyle a clean request', 'Show alerts by email', 'His venues, as their real signs'],
      facts: [['Client', 'Kyle Keaser, Metro Detroit'], ['Status', 'Live'], ['Built with', 'HTML, CSS and JS; a Cloudflare Worker for mail']],
      poster: '/pond/img/sweetbabe.jpg', still: '/pond/img/sweetbabe.jpg', clip: '/pond/img/clips/sweetbabe.mp4',
      href: 'https://sweetbabemusic.com', hrefLabel: 'Visit sweetbabemusic.com',
      gallery: ['/edition/projects/kyle.webp', '/edition/site-tour/sweetbabe-label.webp'] },
    { id: 'ballcap', kind: 'site', title: 'Ballcap Productions', type: 'Website', who: 'Our crew', year: '2026',
      subject: 'A film crew',
      line: 'The site for the crew I shoot with. Each of their films gets its own scene to walk into.',
      body: ['Ballcap Productions is our short-film crew. Their site treats every film as a set: a newsroom control room, a doorway, a forest trail.',
             'It has a screening room for each film and a behind-the-scenes archive. The films themselves live there.'],
      made: ['A scene for every film', 'A screening room and BTS archive', 'Crew pages'],
      facts: [['Studio', 'Ballcap Productions'], ['Status', 'Preview'], ['Built with', 'HTML, CSS and ES modules on a Cloudflare Worker']],
      poster: '/edition/site-tour/bp-newsroom.webp', still: '/pond/img/ballcap.jpg', clip: '/pond/img/clips/ballcap.mp4',
      href: 'https://bcp.labmedia.work/', hrefLabel: 'Visit Ballcap Productions',
      gallery: ['/edition/site-tour/bp-studio-floor.webp', '/pond/img/ballcap.jpg'] },
    { id: 'sideways', kind: 'site', title: 'Sideways Studio', type: 'Website', who: 'Concept', year: '2026',
      subject: 'An animation studio',
      line: 'A redesign for Al and Joe’s hand-drawn animation shop, built from their own work.',
      body: ['Sideways Studio draws everything by hand. The redesign writes their logo in pencil, runs their work as a film strip, and shows each project from storyboard to final frame.',
             'Starting a project is a storyboard too: the brief arrives as a styled email, and whoever takes it claims it in one click. Three directions were built side by side.'],
      made: ['A pencil-written logo', 'Board-to-final project pages', 'A storyboard brief form', 'Three directions'],
      facts: [['For', 'Al and Joe, Sideways Studio'], ['Status', 'Concept'], ['Built with', 'HTML, CSS, canvas; a Cloudflare Worker for briefs']],
      poster: '/pond/img/sideways.jpg', still: '/pond/img/sideways.jpg', clip: '/pond/img/clips/sideways.mp4',
      href: 'https://sideways.labmedia.work/', hrefLabel: 'See the redesign',
      more: [['One Line direction', 'https://ss.labmedia.work/'], ['Letters direction', 'https://ssa.labmedia.work/']],
      gallery: ['/edition/site-tour/sideways-reel-poster.webp'] },
    { id: 'splitbone', kind: 'site', title: 'Splitbone Studios', type: 'Website', who: 'Concept', year: '2026',
      subject: 'A recording studio',
      line: 'A recording studio you can walk through: a 3D tour of the pine-lined garage, real rates, booking.',
      body: ['Splitbone is Tanner Strunk’s at-home recording studio in St. Clair County. The site opens on their bone logo under one spotlight, then lets you walk the pine-lined room in 3D.',
             'Rates and booking sit right there. Pitched to Tanner; not live.'],
      made: ['Their logo, staged under a spotlight', 'A 3D walk-through of the room', 'Rates and a booking flow'],
      facts: [['For', 'Tanner Strunk, Splitbone Studios'], ['Status', 'Concept, pitched'], ['Photo', 'Gabriel Boink']],
      poster: '/edition/site-tour/sb-workshop-small.webp', still: '/pond/img/splitbone-home.jpg', clip: '/pond/img/clips/splitbone.mp4',
      href: 'https://splitbone-room.labmedia.work/', hrefLabel: 'Walk through it',
      gallery: ['/pond/img/splitbone-home.jpg', '/edition/site-tour/sb-studio-sign.webp'] },
  ];

  const tools = [
    { id: 'sun', title: 'Golden Hour', line: 'When the light goes gold, for any day, and which way the sun will be.', href: '/sun.html' },
    { id: 'room', title: 'Room Light', line: 'Pick a look and see where to put your lights.', href: '/room-light.html' },
    { id: 'story', title: 'Story generator', line: 'Shuffle until a short-film premise sticks.', href: '/ideas.html' },
    { id: 'wind', title: 'Drone weather', line: 'Wind, gusts and cloud for a flight today.', href: '/droneweather.html' },
    { id: 'guide', title: 'Drone guide', line: 'From first sim hours to a legal first flight.', href: '/skybound.html' },
    { id: 'ask', title: 'LaB Assistant', line: 'Where to find music, sound, stock or software.', href: '/assistant.html' },
  ];

  // The order the Subjects list runs in: the two showcase films first.
  const subjects = ['moz', 'brass', 'sweetbabe', 'lejuice', 'sideways', 'splitbone', 'ballcap', 'pandys'];
  const all = [...films, ...sites];
  const byId = Object.fromEntries(all.map((p) => [p.id, p]));
  return { themes, films, sites, tools, subjects, all, byId };
})();
