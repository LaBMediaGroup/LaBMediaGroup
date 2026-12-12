/* Everything LaB has made, in one list, for the All work index and the Cut Room.
   Films come from window.LAB_WORK (title-sequence/shared/work.js, the same list the
   homepage uses) so a still or a cut only changes in one place. This file adds what
   those pages need on top: the "Name — Type" label, who it was for, runtimes, and
   The Pandys, which only lives on YouTube. Runtimes are the real files' lengths. */
(() => {
  const W = window.LAB_WORK || { films: [], websites: [] };
  const film = (id) => W.films.find((f) => f.id === id) || {};

  // Order matters: the Cut Room plays them left to right. Client work first.
  const FILMS = [
    { id: 'moz', type: 'Commercial', who: 'Client', runtime: '6:02', seconds: 362,
      line: 'A one-day brand film for a Detroit interior design studio, built around the spaces themselves.',
      shot: 'Filmed July 1, 2024', yt: 'HtF4L9RpkaU', notes: '/portfolio.html#moz' },
    { id: 'brass', type: 'Artist film', who: 'Artist', runtime: '10:01', seconds: 601,
      line: 'A painter’s home studio, in his own words. Filmed in one day in Ferndale.',
      shot: 'Filmed March 4, 2024', yt: 'CPvxM8GrCg8', notes: '/portfolio.html#artist' },
    { id: 'lejuice', type: 'Commercial', who: 'Client', runtime: '1:00', seconds: 60,
      line: 'A minute inside a Rochester juice bar the week before it opened. MOZ Interiors designed the room.',
      notes: '/portfolio.html' },
    { id: 'scattered', type: 'Short film', who: 'Festival', runtime: '4:49', seconds: 289,
      line: 'Shot and cut in a weekend for the Detroit 48 Hour Film Project. Best Use of Character and 3rd Best Film.',
      yt: 'bwmKomu0xPo', notes: '/portfolio.html#scattered' },
    { id: 'gone', type: 'Short film', who: 'Festival', runtime: '4:55', seconds: 295,
      line: 'One building. No way out. Premiered at the Senate Theater for Horror Film Roulette XIII.',
      yt: 'v3u32w66o-E', notes: '/portfolio.html#gone' },
    { id: 'boy', type: 'Short film', who: 'Festival', runtime: '5:05', seconds: 305,
      line: 'Thirteen crew, four days, more footage than time. The Comedy Roll 2026, directed by Bobby and Al.',
      yt: 'BsIad5S8bQc', notes: '/portfolio.html#itsaboy' },
    { id: 'trail', type: 'Short film', who: 'Festival', runtime: '3:49', seconds: 229,
      line: 'A bike ride, and a camera that seems to be haunted. Best Editing at Horror Film Roulette 2025.',
      yt: 'rtEs8chuDlM', notes: '/portfolio.html#trail-dead' },
    { id: 'lookout', type: 'Short film', who: 'Festival', runtime: '5:05', seconds: 305,
      line: 'Joining the gym was easy. Cancelling is another story. Top 25 at The Comedy Roll 2025.',
      yt: 'G0zfFWwQuZA', notes: '/portfolio.html#lookout' },
    { id: 'pandys', type: 'Music video', who: 'Band', title: 'The Pandys', year: '2024', runtime: null, seconds: 240,
      line: 'A live-session music video built around raw rehearsal energy and minimal interference.',
      shot: 'Filmed January 2024', yt: 'ZXYtZmIRiRI', img: '/images/pandys-still.jpg',
      vid: '/assets/hero-v5/ThePandys-Clip.mp4', notes: '/portfolio.html#pandys' },
  ].map((f) => {
    const base = film(f.id);
    return {
      kind: 'film',
      title: f.title || base.title,
      year: f.year || base.year,
      img: f.img || base.indexStill || base.img,
      poster: f.img || base.img,
      vid: f.vid || base.vid,
      full: base.full || null,
      watch: f.yt ? 'https://www.youtube.com/watch?v=' + f.yt : base.full,
      ...f,
    };
  });

  const SITES = [
    { id: 'sweetbabe', title: 'Sweet Babe', type: 'Website', who: 'Client', year: '2026',
      line: 'Booking for Kyle Keaser’s live acoustic act. Venues drop the needle, hear him, and send a date in a few taps.',
      img: '/pond/img/sweetbabe.jpg', vid: '/pond/img/clips/sweetbabe.mp4',
      href: 'https://sweetbabemusic.com', hrefLabel: 'Visit sweetbabemusic.com',
      built: 'Booking mailer, show alerts, a record you can scratch' },
    { id: 'ballcap', title: 'Ballcap Productions', type: 'Website', who: 'Our crew', year: '2026',
      line: 'The site for the crew we shoot with. Each film gets its own scene: Scattered’s control room, Gone’s doorway, Trail Dead’s forest.',
      img: '/pond/img/ballcap.jpg', vid: '/pond/img/clips/ballcap.mp4',
      href: 'https://bcp.labmedia.work/', hrefLabel: 'Visit Ballcap Productions',
      built: 'Film chapters, screening room, behind-the-scenes archive' },
    { id: 'sideways', title: 'Sideways Studio', type: 'Website', who: 'Concept', year: '2026',
      line: 'A redesign for Al and Joe’s hand-drawn animation shop, built from their own work. Three directions, side by side.',
      img: '/pond/img/sideways.jpg', vid: '/pond/img/clips/sideways.mp4',
      href: 'https://sideways.labmedia.work/', hrefLabel: 'See the redesign',
      more: [['One Line direction', 'https://ss.labmedia.work/'], ['Letters direction', 'https://ssa.labmedia.work/']],
      built: 'Storyboard brief form, film-in-letters wordmark' },
    { id: 'splitbone', title: 'Splitbone Studios', type: 'Website', who: 'Concept', year: '2026',
      line: 'A recording studio you can walk through: a 3D tour of the pine-lined garage, real rates, booking. Pitched, not live.',
      img: '/pond/img/splitbone-home.jpg', vid: '/pond/img/clips/splitbone.mp4',
      href: 'https://splitbone-room.labmedia.work/', hrefLabel: 'Walk through it',
      built: '3D room with baked light, booking flow' },
  ].map((s) => ({ kind: 'site', ...s }));

  const TOOLS = [
    { id: 'sun', title: 'Golden Hour', line: 'When the light goes gold, from anywhere, for any day, and which way the sun will be.', href: '/sun.html', img: '/assets/tools-page.webp' },
    { id: 'room', title: 'Room Light', line: 'Pick a look and see where to put your lights, with the kit you actually own.', href: '/room-light.html', img: '/edition/light-study/interview-key.webp' },
    { id: 'story', title: 'Story generator', line: 'Fridge magnets for short films. Shuffle until a premise sticks.', href: '/ideas.html', img: '/pond/img/story-fridge.webp' },
    { id: 'wind', title: 'Drone weather', line: 'Wind, gusts and cloud for a flight today, in plain words.', href: '/droneweather.html', img: '/pond/img/course-overview.webp' },
    { id: 'guide', title: 'Drone guide', line: 'From first sim hours to a legal first flight.', href: '/skybound.html', img: '/pond/img/course-portrait.webp' },
    { id: 'ask', title: 'LaB Assistant', line: 'Ask where to find music, sound effects, stock or software.', href: '/assistant.html', img: '/assets/resources-hero.webp' },
  ].map((t) => ({ kind: 'tool', type: 'Tool', who: 'Free', ...t }));

  window.LAB_INDEX = { films: FILMS, sites: SITES, tools: TOOLS };
})();
