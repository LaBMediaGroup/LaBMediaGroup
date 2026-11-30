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
    steps:[
      {title:"Place the chair", action:"Turn off the ceiling lights if you can. Leave space behind the chair and frame the speaker at seated eye height.", check:"Check the outline of their head. Shift the chair if a door edge or post cuts through it.", frame:0},
      {title:"Light one cheek", action:"Leave the GVM off. Put the diffused LiteMat about 1 m away, 45° to camera-left and just above eye level.", check:"Expose for the bright cheek. Lower the light a little if the brow hides the eyes.", frame:0},
      {title:"Lift the far eye", action:"Hold a white board on camera-right. If the eye is still too dark, aim the GVM into the board and bring it up slowly.", check:"Stop when you can read the far eye and that cheek still has some shadow.", frame:1}
    ],
    why:'A broad source close to the face makes a gradual transition into shadow. Bounced fill lets you choose how much of the far cheek the audience can read.',
    fix:'Two nose shadows? Turn off the GVM. Aim it deeper into the bounce so direct light from the panel misses the face.',
    sub:'One fixture is enough for the first frame. With only a small panel, light a large patch of white board and use that patch as your key.'
  },
  window: {
    title:'Quiet window light',tags:['window'], states:['Window alone','Add negative fill'],kit:'Side window · black cloth or board',sources:['negative','arri'],
    steps:[
      {title:"Find soft daylight", action:"Turn off the room lights. Seat the subject beside a window with indirect daylight and turn their nose slightly toward it.", check:"The window-side cheek should be brighter, with a soft shadow beside the nose.", frame:0},
      {title:"Check the far cheek", action:"Frame from the shadow side. Hold the camera exposure and have the subject stay on their mark.", check:"If the far cheek looks almost as bright, the pale room may be bouncing light back.", frame:0},
      {title:"Bring in black cloth", action:"Stand a matte black cloth or board beside the far cheek, just outside the shot. Move it closer a little at a time.", check:"Watch that cheek darken. Stop while the eye still reads.", frame:1}
    ],
    views:['Daylight wraps around the face. The pale room sends some light back into the shadow cheek.','The window-side forehead stays bright. The far cheek gets darker as the black surface intercepts light returning from the room.'],
    placement:['Window on camera-left, slightly forward of the face. Leave the far side open to the room.','Keep the same window. Stand black cloth or board vertically beside the shadow cheek, camera-right.'],
    why:'Negative fill absorbs light that would otherwise reach the shadow side. In a dark room with little bounce, the same board may have very little effect.',
    fix:'A sharp patch of sun crosses the nose? Try a part of the window without direct sun, or draw a sheer. Recheck exposure when daylight changes.',
    sub:'At night, put the diffused LiteMat where the window would be. Match the direction and apparent size you liked.',
    plot:[[[-1.05,-.32,'Side window']],[[ -1.05,-.32,'Side window'],[.43,0,'Black board','flag']]]
  },
  backwindow:{
    title:'Face against daylight',tags:['window','panel'],states:['Rear window','Add face light'],kit:'Bright window · LiteMat or white reflector',sources:['daylight'],
    steps:[
      {title:"Frame the window", action:"Put the window behind one shoulder. Expose for the outside detail you want and lock the exposure.", check:"Pick one detail outside you want to keep visible.", frame:0},
      {title:"Bring light to the face", action:"Place the diffused panel just outside frame, in front and to camera-left. Start a little above eye level.", check:"Watch the eyes as you bring up the panel. The window should stay the same brightness.", frame:1},
      {title:"Balance face and window", action:"Raise the panel until the expression reads. If it cannot compete, draw a sheer or change your angle.", check:"Check both the expression and the detail you picked outside.", frame:1}
    ],
    views:['The window lights the outline of the head. The front of the face sits mostly in shadow.','With exposure held, the panel opens the face. Compare the window patch in both frames.'],
    placement:['Window behind the subject on camera-right. Camera faces toward the window.','Leave the window and camera fixed. Add the LiteMat forward on camera-left, just above the face.'],
    why:'Exposure changes affect both the face and exterior. Lighting the face changes their brightness relationship inside the shot.',
    fix:'If the face looks pasted on, lower the panel and check the edge light. A little shadow helps the subject belong in the room.',
    sub:'Bounce daylight back onto the face with a white board if it catches enough light. A small panel may need to be close for a tight shot.',
    plot:[[[.71,1.1,'Rear window']],[[.71,1.1,'Rear window'],[-.65,-.67,'Face panel']]]
  },
  practical:{
    title:'Warm lamplit scene',tags:['lamp','tube'],states:['Room lamp','Support with tube'],kit:'Warm room lamp · one tube or small panel',sources:['lamp','arri'],
    steps:[
      {title:"Place the room lamp", action:"Put the warm lamp beside the subject, slightly behind their face. Lock white balance.", check:"Look for a warm patch on the temple nearest the lamp.", frame:0},
      {title:"Hide a second light", action:"On the lamp side, hide a tube a little forward and above eye height. Start dim and match its color to the lamp.", check:"Watch the eye on the lamp side lift while the other cheek stays darker.", frame:1},
      {title:"Test the illusion", action:"Raise the tube until the expression reads. Switch it off and back on once.", check:"The lamp should still look like the source. Check the direction of the nose shadow.", frame:1}
    ],
    views:['A warm side marks the temple. The eye socket and the front of the face are dark.','The eye and cheek open up on the lamp side. The other cheek keeps the scene’s night-time contrast.'],
    placement:['Warm lamp beside and slightly behind the subject on camera-left.','Hide the tube just forward on camera-left. Aim across the face from the same side as the lamp.'],
    why:'A practical is a working light in the scene. It gives the viewer a reason for the light; a second fixture can extend that effect onto the actor.',
    fix:'If skin looks orange on one side and green on the other, isolate the sources. Test each on a neutral card under the same white balance. Matching Kelvin numbers alone may leave a tint difference.',
    sub:'Use the GVM from the same side in CCT mode. If the source makes a second sharp shadow, bounce it into a small neutral surface on the lamp side.',
    plot:[[[-.58,.13,'Room lamp']],[[ -.58,.13,'Room lamp'],[-.5,-.34,'Hidden tube']]]
  },
  tube:{
    title:'A cool edge in a dark room',tags:['tube'],states:['One tube','Add edge tube'],kit:'Two tubes · dark background',sources:['arri'],
    steps:[
      {title:"Shape the face", action:"Stand one tube vertically on camera-left, forward of the subject and just above eye level. Aim it across the face.", check:"Check the nose shadow and where the far cheek meets the background.", frame:0},
      {title:"Trace the far shoulder", action:"Place a second vertical tube behind the far shoulder on camera-right. Keep it outside the lens angle.", check:"Look for a thin highlight along the ear or shoulder. The face should keep its shape.", frame:1},
      {title:"Set the edge brightness", action:"Raise the rear tube slowly. Back it down if the outline grabs your attention first.", check:"Check that the eyes still draw attention and the dark parts of the frame stay clear.", frame:1}
    ],
    views:['A single tube shapes the face. The far outline merges into the darker background.','A narrow cooler highlight traces the far side of the head. The main nose shadow still points the same way.'],
    placement:['First tube forward on camera-left, vertical, around eye height.','Second tube behind and to camera-right, aimed at the far shoulder and ear. Shield stray light from the lens.'],
    why:'The first tube shapes the face. The rear tube separates its outline. Keeping these jobs distinct makes it easier to adjust the shot.',
    fix:'A milky image when the rear tube comes on is often flare. Move the tube farther outside the lens angle or put a flag between it and the lens.',
    sub:'With a single tube, use it as the key. Move the actor against a lighter or darker part of the background to find separation.',
    plot:[[[-.7,-.5,'Vertical key tube']],[[ -.7,-.5,'Vertical key tube'],[.48,.51,'Edge tube']]]
  },
  point:{
    title:'Hard cut or soft bounce',tags:['point'],states:['Direct point','Bounce the point'],kit:'One small point source · matte white board',sources:['arri'],
    steps:[
      {title:"Try the direct light", action:"Place the small light forward on camera-left and a little above the face. Lock camera exposure.", check:"Remember the brightness of the lit cheek and the sharp edge of the nose shadow.", frame:0},
      {title:"Turn it into a bounce", action:"Face a broad matte white board toward the actor. Aim the lamp into the board from the side and keep direct light off the face.", check:"The nose shadow should have a softer edge. A second sharp shadow suggests direct spill.", frame:1},
      {title:"Match the bright cheek", action:"Light a wide patch of board. Bring it closer or raise lamp output until the cheek looks as bright as before.", check:"Compare the shadow edges again at similar cheek brightness.", frame:1}
    ],
    views:['The nose draws a distinct shadow edge and fine facial relief stands out.','The same side is lit, but the nose shadow rolls off more gradually. Lamp output was raised for the bounce.'],
    placement:['Small direct source forward on camera-left.','The point source faces a white board. The board sends a broad patch of light toward the subject.'],
    why:'Softness depends on how large the illuminated surface appears from the face. A dimmer changes brightness; widening a lit bounce patch changes the shadow edge.',
    fix:'Still seeing a crisp second shadow? Block the direct path from lamp to subject and check whether the whole board is actually lit.',
    sub:'A narrow panel aimed at a white wall can also demonstrate the bounce. The direct comparison will depend on its emitting area.',
    plot:[[[-.73,-.8,'Small source']],[[ -.69,-.28,'Point toward board','bounce'],[-.73,-.8,'White board']]]
  },
  mixed:{
    title:'Untangle mixed light',tags:['window','overhead'],states:['Window + ceiling','Window only'],kit:'Daylight window · switchable ceiling light',sources:['daylight','arri'],
    steps:[
      {title:"Record the room as it is", action:"Seat the subject by the side window with the ceiling light on. Lock exposure and white balance. Record five seconds.", check:"Look at the color of the forehead and the shadows under the brow.", frame:0},
      {title:"Switch off the overhead", action:"Leave the camera settings alone. Switch off only the ceiling light and record the same frame.", check:"Compare the forehead and both eyes. Which version suits the scene?", frame:1},
      {title:"Support the window", action:"For the window-lit look, leave the overhead off. If the eyes need light, try a white board or a matching panel from the window side.", check:"Check that skin color stays consistent as the subject turns.", frame:1}
    ],
    views:['The warm overhead reaches the forehead while cooler daylight crosses the face from the side.','The warm top patch disappears. The remaining shadows follow the window and the face is dimmer overall.'],
    placement:['Side window on camera-left with a warm ceiling source above the subject.','Switch off the ceiling source and keep the camera settings locked for the comparison.'],
    why:'White balance shifts the entire image. A single setting cannot independently correct two differently colored lights falling on one face.',
    fix:'If you must keep the ceiling light, move the subject out of its direct pool or screen it off the face. Check for flicker by recording at the frame rate, shutter and dimmer level you will actually use.',
    sub:'If the ceiling light is the intended source, start after dark or reduce window spill. Add a matching panel only where the face needs it.',
    plot:[[[ -.95,-.29,'Side window'],[0,-.02,'Warm overhead','ceiling']],[[ -.95,-.29,'Side window']]]
  }
};
