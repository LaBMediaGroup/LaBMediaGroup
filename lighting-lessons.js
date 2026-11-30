// Floor coordinates are metres relative to the subject. The camera looks along +Y.
const lightSources = {
  arri: ['ARRI Lighting Handbook, pp. 5–17', 'https://www.arri.com/resource/blob/83996/409091c612f371b0c68b41d9dcb636db/arri-lighting-handbook-english-data.pdf'],
  daylight: ['Nicholas Kraus on working with windows', 'https://aputure.com/en-US/case-studies/lighting-bad-influence'],
  negative: ['Jon Joffin, ASC, on negative fill', 'https://theasc.com/article/shot-craft-remote-location-lighting-with-jon-joffin-asc/'],
  lamp: ['Ellen Kuras, ASC, on lighting from practicals', 'https://theasc.com/article/forget-me-not-eternal-sunshine-of-the-spotless-mind/'],
  litemat: ['LiteGear S2 LiteMat 4 data sheet', 'https://www.litegear.com/wp-content/uploads/2019/06/S2-LiteMat-4-Data-Sheet-1.pdf']
};
const lightLessons = {
  interview: {
    title:'Soft interview', tags:['panel'], states:['Key only','Key + bounced fill'], sources:['arri','litemat'],
    kit:'LiteMat 4 S2 · GVM panel or white board',
    steps:['Seat your speaker with space behind the chair. Frame at seated eye height. Turn the ceiling lights off for the first take if the room allows.',
      'Bring the diffused LiteMat just outside frame, about 45° to camera-left. Start roughly 1 m away and a little above eye level. Expose for the lit cheek.',
      'On camera-right, try a white board catching spill from the key. If the far eye still disappears, aim the GVM into a neutral wall or board on that side. Raise it slowly.'],
    why:'A broad source close to the face makes a gradual transition into shadow. Bounced fill lets you choose how much of the far cheek the audience can read.',
    fix:'Two nose shadows? Turn off the GVM. Aim it deeper into the bounce so direct light from the panel misses the face.',
    sub:'One fixture is enough for the first frame. With only a small panel, light a large patch of white board and use that patch as your key.'
  },
  window: {
    title:'Quiet window light',tags:['window'], states:['Window alone','Add negative fill'],kit:'Side window · black cloth or board',sources:['negative','arri'],
    steps:['Start with room lights off. Put the subject alongside a window with indirect daylight. Turn their nose a little toward the glass. Frame the shadow side of the face.',
      'Watch the cheek away from the window. Pale walls can return enough daylight to flatten it.',
      'Bring a matte black surface just outside frame on the shadow side, beside the subject. Move it closer until the cheek gains shape. Keep the face and camera still.'],
    views:['Daylight wraps around the face. The pale room sends some light back into the shadow cheek.','The window-side forehead stays bright. The far cheek gets darker as the black surface intercepts light returning from the room.'],
    placement:['Window on camera-left, slightly forward of the face. Leave the far side open to the room.','Keep the same window. Stand black cloth or board vertically beside the shadow cheek, camera-right.'],
    why:'Negative fill absorbs light that would otherwise reach the shadow side. In a dark room with little bounce, the same board may have very little effect.',
    fix:'A sharp patch of sun crosses the nose? Try a part of the window without direct sun, or draw a sheer. Recheck exposure when daylight changes.',
    sub:'At night, put the diffused LiteMat where the window would be. Match the direction and apparent size you liked.',
    plot:[[[-1.05,-.32,'Side window']],[[ -1.05,-.32,'Side window'],[.43,0,'Black board','flag']]]
  },
  backwindow:{
    title:'Face against daylight',tags:['window','panel'],states:['Rear window','Add face light'],kit:'Bright window · LiteMat or white reflector',sources:['daylight'],
    steps:['Frame the window behind and to one side. Decide which exterior details you need to keep. Set your exposure and lock it.',
      'Check the face at that exposure. If the eyes become a silhouette, bring a large panel close on the open front side. Keep it just outside frame.',
      'Raise only the panel until the expression reads. If the exterior still overwhelms your kit, change the angle, draw a sheer or film when the window is dimmer.'],
    views:['The window lights the outline of the head. The front of the face sits mostly in shadow.','With exposure held, the panel opens the face. Compare the window patch in both frames.'],
    placement:['Window behind the subject on camera-right. Camera faces toward the window.','Leave the window and camera fixed. Add the LiteMat forward on camera-left, just above the face.'],
    why:'Exposure changes affect both the face and exterior. Lighting the face changes their brightness relationship inside the shot.',
    fix:'If the face looks pasted on, lower the panel and check the edge light. A little shadow helps the subject belong in the room.',
    sub:'Bounce daylight back onto the face with a white board if it catches enough light. A small panel may need to be close for a tight shot.',
    plot:[[[.71,1.1,'Rear window']],[[.71,1.1,'Rear window'],[-.65,-.67,'Face panel']]]
  },
  practical:{
    title:'Warm lamplit scene',tags:['lamp','tube'],states:['Room lamp','Support with tube'],kit:'Warm room lamp · one tube or small panel',sources:['lamp','arri'],
    steps:['Choose the lamp that seems to light the scene. Place it beside the subject, just behind their face. It can be in frame or just beyond the edge.',
      'Keep the camera white balance fixed. Hide a tube on the lamp side, a little forward of the face and above the eyes. Start dim and bring its color close to the lamp.',
      'Raise the tube until you can read the expression. Switch it off once. The source direction should still make sense in both frames.'],
    views:['A warm side marks the temple. The eye socket and the front of the face are dark.','The eye and cheek open up on the lamp side. The other cheek keeps the scene’s night-time contrast.'],
    placement:['Warm lamp beside and slightly behind the subject on camera-left.','Hide the tube just forward on camera-left. Aim across the face from the same side as the lamp.'],
    why:'A practical is a working light in the scene. It gives the viewer a reason for the light; a second fixture can extend that effect onto the actor.',
    fix:'If skin looks orange on one side and green on the other, isolate the sources. Test each on a neutral card under the same white balance. Matching Kelvin numbers alone may leave a tint difference.',
    sub:'Use the GVM from the same side in CCT mode. If the source makes a second sharp shadow, bounce it into a small neutral surface on the lamp side.',
    plot:[[[-.58,.13,'Room lamp']],[[ -.58,.13,'Room lamp'],[-.5,-.34,'Hidden tube']]]
  },
  tube:{
    title:'A cool edge in a dark room',tags:['tube'],states:['One tube','Add edge tube'],kit:'Two tubes · dark background',sources:['arri'],
    steps:['Set a vertical tube just out of frame on camera-left, forward of the face. Raise it a little above seated eye level and aim across the subject.',
      'To separate the head from a dark background, put a second vertical tube behind the far shoulder on camera-right. Keep it outside the camera’s view.',
      'Watch the shadow-side ear and jaw while you raise the second tube. Back it down if a bright outline steals attention from the expression.'],
    views:['A single tube shapes the face. The far outline merges into the darker background.','A narrow cooler highlight traces the far side of the head. The main nose shadow still points the same way.'],
    placement:['First tube forward on camera-left, vertical, around eye height.','Second tube behind and to camera-right, aimed at the far shoulder and ear. Shield stray light from the lens.'],
    why:'The first tube shapes the face. The rear tube separates its outline. Keeping these jobs distinct makes it easier to adjust the shot.',
    fix:'A milky image when the rear tube comes on is often flare. Move the tube farther outside the lens angle or put a flag between it and the lens.',
    sub:'With a single tube, use it as the key. Move the actor against a lighter or darker part of the background to find separation.',
    plot:[[[-.7,-.5,'Vertical key tube']],[[ -.7,-.5,'Vertical key tube'],[.48,.51,'Edge tube']]]
  },
  point:{
    title:'Hard cut or soft bounce',tags:['point'],states:['Direct point','Bounce the point'],kit:'One small point source · matte white board',sources:['arri'],
    steps:['Place the small source forward and to camera-left, a little above the face. Look at the edge of the nose shadow before changing anything.',
      'Place a broad white board near the original source position, facing the actor. Move the lamp off to the side and aim it into the board. Keep direct light off the face.',
      'Light a wide patch of the board. Bounce costs output. Bring the board closer or raise lamp output until the lit cheek looks close to the first frame. Keep camera exposure fixed.'],
    views:['The nose draws a distinct shadow edge and fine facial relief stands out.','The same side is lit, but the nose shadow rolls off more gradually. Lamp output was raised for the bounce.'],
    placement:['Small direct source forward on camera-left.','The point source faces a white board. The board sends a broad patch of light toward the subject.'],
    why:'Softness depends on how large the illuminated surface appears from the face. A dimmer changes brightness; widening a lit bounce patch changes the shadow edge.',
    fix:'Still seeing a crisp second shadow? Block the direct path from lamp to subject and check whether the whole board is actually lit.',
    sub:'A narrow panel aimed at a white wall can also demonstrate the bounce. The direct comparison will depend on its emitting area.',
    plot:[[[-.73,-.8,'Small source']],[[ -.69,-.28,'Point toward board','bounce'],[-.73,-.8,'White board']]]
  },
  mixed:{
    title:'Untangle mixed light',tags:['window','overhead'],states:['Window + ceiling','Window only'],kit:'Daylight window · switchable ceiling light',sources:['daylight','arri'],
    steps:['With the subject seated near the side window, record five seconds with the existing ceiling light on. Lock exposure and white balance.',
      'Turn only the ceiling light off. Compare the forehead, eye sockets and shadow cheek. Decide which source you want the audience to feel.',
      'For a daylight-led look, leave the overhead off. If the face needs help, return daylight with a white board or add a daylight-matched panel from the window side.'],
    views:['The warm overhead reaches the forehead while cooler daylight crosses the face from the side.','The warm top patch disappears. The remaining shadows follow the window and the face is dimmer overall.'],
    placement:['Side window on camera-left with a warm ceiling source above the subject.','Switch off the ceiling source and keep the camera settings locked for the comparison.'],
    why:'White balance shifts the entire image. A single setting cannot independently correct two differently colored lights falling on one face.',
    fix:'If you must keep the ceiling light, move the subject out of its direct pool or screen it off the face. Check for flicker by recording at the frame rate, shutter and dimmer level you will actually use.',
    sub:'If the ceiling light is the intended source, start after dark or reduce window spill. Add a matching panel only where the face needs it.',
    plot:[[[ -.95,-.29,'Side window'],[0,-.02,'Warm overhead','ceiling']],[[ -.95,-.29,'Side window']]]
  }
};
