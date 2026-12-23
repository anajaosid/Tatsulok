// Everyone you can meet on the street. `talk` returns a story scene.

export const NPC_DEFS = [
  /* ------------------------------- IBABA ------------------------------ */
  {
    id: 'nanay', look: 'nanay', name: 'Nanay', level: 'ibaba', x: -13.4, y: 0, z: -5.4, facing: 1, talk: true, zr: 2.2,
    pose: 'wash', bark: ['Nakakain ka na ba?', 'Mag-iingat ka sa labas, anak.', 'Mahal ang bawat piso ngayon.'],
    when: (g) => g.state.flags.woken,
  },
  {
    id: 'bea', look: 'bea', name: 'Bea', level: 'ibaba', x: -9.5, y: 0, z: -5.8, talk: true, zr: 2.2,
    behaviour: { type: 'wander', x0: -17, x1: -8.5, speed: 1.0 },
    bark: ['Kuya, may binato akong aso kanina!', 'Gusto kong pumasok sa paaralan.', 'Gumamela! Meron sa guho, kuya.'],
    when: (g) => g.state.flags.woken,
  },
  { id: 'tatay_ghost', look: 'tatay', name: 'Tatay', level: 'ibaba', x: 29.6, y: 0, z: -4.6, facing: -1, talk: false, pose: 'idle', when: (g) => !!g.state.flags.ghostSeen },

  {
    id: 'nena', look: 'nena', name: 'Aling Nena', level: 'ibaba', x: 4.6, y: 0, z: -1.1, talk: true, reach: 1.5,
    bark: ['Bawal umutang — pero sige, ilista mo na.', 'May gamot ka ba para sa ubo?', 'Ang mahal ng bigas. Ang mahal ng lahat.'],
  },
  {
    id: 'luz', look: 'luz', name: 'Kapitana Luz', level: 'ibaba', x: -41, y: 0, z: -4.6, talk: true, zr: 2.4,
    pose: 'work', bark: ['May listahan na naman sila.', 'Kumusta ang pamilya mo?', 'Kung may kailangan, pumunta ka sa Barangay.'],
  },
  {
    id: 'kulas', look: 'kulas', name: 'Mang Kulas', level: 'ibaba', x: 17.2, y: 0, z: -1.2, talk: true, reach: 1.5,
    bark: ['May narinig akong boses sa radyo...', 'Si Bea? Nandito siya kanina.', 'Hindi ko na alam kung ano ang totoo.'],
  },
  {
    id: 'boyet', look: 'boyet', name: 'Boyet', level: 'ibaba', x: -63, y: 0, z: -1.2, talk: true,
    behaviour: { type: 'wander', x0: -68, x1: -56, speed: 1.3 },
    bark: ['Tara, laro tayo!', 'Sabi nila, huwag na kaming maglaro rito.', 'Mainit. Parang laging mainit.'],
  },
  {
    id: 'sebo', look: 'sebo', name: 'Lolo Sebo', level: 'ibaba', x: -24.5, y: 0, z: -1.2, talk: true,
    pose: 'sit', bark: ['Noong bata pa ako, may araw pa.', 'Ang hagdang iyan, matagal na bago tayo ipinanganak.', 'Huwag mong pababayaan ang pamilya mo.'],
  },
  {
    id: 'pacing', look: 'pacing', name: 'Lola Pacing', level: 'ibaba', x: 20.4, y: 0, z: -2.6, talk: true, zr: 2,
    behaviour: { type: 'wander', x0: 16, x1: 26, speed: 0.6 },
    bark: ['May mga litrato ako sa bahay...', 'Nawawala ang mga tao rito. Umuuwi na lang walang dala.', 'Tumulong ka, anak.'],
  },
  {
    id: 'dodong', look: 'dodong', name: 'Guwardiya Dodong', level: 'ibaba', x: 30.6, y: 0, z: -2.9, talk: true, reach: 1.6, zr: 3.4,
    bark: ['Pahintulot muna bago umakyat.', 'Huwag kang magmadali. Lahat dahan-dahan.', 'May mga umaakyat nang walang papel. Hindi na bumabalik.'],
  },
  {
    id: 'tindera', look: 'tindera', name: 'Ate Marites', level: 'ibaba', x: 57.4, y: 0, z: -1.4, talk: true, reach: 1.6, pose: 'work',
    bark: ['Pili ka lang, mura lang.', 'May sardinas, may kape, may gamot.', 'Bawal umutang — pero sige.'],
  },
  {
    id: 'labandera', look: 'labandera', name: 'Aling Cora', level: 'ibaba', x: 78, y: 0, z: -2.2, talk: true, zr: 2,
    pose: 'wash', bark: ['Ang init ng tubig dito.', 'Tumulong ka sa relief, ha?', 'Nawawala si Lito. Walang imik.'],
  },
  {
    id: 'tambay', look: 'tambay', name: 'Mang Tonyo', level: 'ibaba', x: -57, y: 0, z: -1.1, talk: true,
    behaviour: { type: 'wander', x0: -58, x1: -53, speed: 0.7 },
    bark: ['Wala namang trabaho, kaya dito lang kami.', 'May nagsabing may opening sa Gitna.', 'Huwag kang magtiwala sa mga listahan.'],
  },
  {
    id: 'nanay2', look: 'nanay2', name: 'Aling Liza', level: 'ibaba', x: -66.5, y: 0, z: -1.3, talk: true,
    behaviour: { type: 'wander', x0: -69, x1: -64, speed: 0.8 },
    bark: ['Dalawang anak ko, gutom pa rin.', 'Salamat sa relief.', 'Teka, si Elias, di ba? Anak ni Rosa.'],
  },
  {
    id: 'obrero', look: 'obrero', name: 'Kuya Ramil', level: 'ibaba', x: 27.4, y: 0, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: 24, x1: 30, speed: 1.1 },
    bark: ['Bakit ayaw nilang ayusin ang hagdan?', 'Mainit ang semento. Parang buhay.', 'Nawawala ang mga kasama namin sa baba.'],
  },
  {
    id: 'estudyante', look: 'estudyante', name: 'Estudyante', level: 'ibaba', x: -87.5, y: 0, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: -89, x1: -85, speed: 1.4 },
    bark: ['Sarado ang Silid 6-B.', 'May narinig akong umiiyak sa pasilyo.', 'Gusto kong umakyat paglaki ko.'],
  },
  {
    id: 'tikboy', look: 'tikboy', name: 'Tikboy', level: 'ibaba', x: -60.5, y: 0, z: -1.5, talk: true,
    behaviour: { type: 'wander', x0: -64, x1: -57, speed: 1.6 },
    bark: ['Ang bilis ko, kuya!', 'Wala nang ibang laro rito.', 'Huwag mo akong sabihin kay Nanay.'],
  },
  {
    id: 'inday', look: 'inday', name: 'Inday', level: 'ibaba', x: -61.8, y: 0, z: -1.7, talk: true, when: (g) => !g.state.flags.belenLetter || !g.state.flags.belenReplied,
    behaviour: { type: 'wander', x0: -63, x1: -59, speed: 1.4 },
    bark: ['Gusto kong makita ang nanay ko.', 'May nanay akong nagtatrabaho sa itaas.'],
  },
  {
    id: 'doktor_ib', look: 'doktor', name: 'Dra. Almira', level: 'ibaba', x: -45.6, y: 0, z: -4.6, talk: true, zr: 2.2, pose: 'work',
    when: (g) => g.state.flags.woken,
    bark: ['Kung may sakit, pumunta ka sa Barangay.', 'Uminom ng tubig. Kumain.'],
  },

  /* ------------------------------- GITNA ------------------------------ */
  {
    id: 'salcedo', look: 'salcedo', name: 'G. Salcedo', level: 'gitna', x: -9.4, y: 30, z: -4.8, talk: true, zr: 2.4, pose: 'sitType',
    bark: ['Bilisan mo ang filing.', 'May bagong listahan tayo.', 'Wala kang magagawa. Ganyan ang sistema.'],
  },
  {
    id: 'rina', look: 'rina', name: 'Rina', level: 'gitna', x: -4.6, y: 30, z: -4.4, talk: true, zr: 2.2, pose: 'sitType',
    bark: ['Kailangan ko ng ₱300...', 'Hindi ako makakatagal dito.', 'Si Ramon? Tinanggal daw siya.'],
  },
  {
    id: 'marco', look: 'marco', name: 'Marco', level: 'gitna', x: 1.5, y: 30, z: -4.4, talk: true, zr: 2.2, pose: 'sitType',
    bark: ['Isang tao na lang ang kasama ko sa bahay.', 'Huwag kang magtiwala sa mga kasama mo.', 'May pinipilit silang pumirma.'],
  },
  {
    id: 'dizon', look: 'dizon', name: "Ma'am Dizon", level: 'gitna', x: 7.5, y: 30, z: -4.6, talk: true, zr: 2.2, pose: 'sitType',
    bark: ['Nawala ang lesson plan ko.', 'Ang mga bata, naiiba na ang pananaw.', 'Tumulong ka sa paaralan, ha.'],
  },
  {
    id: 'ong', look: 'ong', name: 'Gng. Ong', level: 'gitna', x: 12.5, y: 30, z: -4.6, talk: true, zr: 2.2, pose: 'work',
    bark: ['Huwag mong ibubunyag ang listahan.', 'Gusto kong umakyat. Seryoso ako.', 'Ang mga nasa baba, kasama sa plano.'],
  },
  {
    id: 'kolektor', look: 'kolektor', name: 'Kolektor', level: 'gitna', x: 21, y: 30, z: -1.2, talk: true, reach: 1.6,
    behaviour: { type: 'wander', x0: 16, x1: 26, speed: 1.2 },
    bark: ['Utapos na ang linggo.', 'Sino pa ang may utang?', 'Huwag ka nang mag-away, Elias.'],
  },
  {
    id: 'guardg', look: 'guardg', name: 'Seguridad', level: 'gitna', x: -20, y: 30, z: -1.2, talk: true, reach: 1.6,
    bark: ['Wala kang business dito.', 'Pumirma ka muna sa talaan.', 'Bawal ang mga nasa blacklist.'],
  },
  {
    id: 'opisyal', look: 'opisyal', name: 'G. Bautista', level: 'gitna', x: -16, y: 30, z: -4.4, talk: true, zr: 2.2, pose: 'work',
    bark: ['Bakit nandito ka?', 'Sumunod ka sa mga patakaran.', 'Ang antas ay hindi para sa lahat.'],
  },
  {
    id: 'joy', look: 'joy', name: 'Ate Joy', level: 'gitna', x: -62, y: 30, z: -1.3, talk: true,
    behaviour: { type: 'wander', x0: -64, x1: -59, speed: 1.0 },
    bark: ['Naabot ko na yung pabor ni Salcedo.', 'Kumusta si Tatay?', 'May dala akong pagkain mula sa baba.'],
  },
  {
    id: 'commuter', look: 'commuter', name: 'Pasahero', level: 'gitna', x: 36, y: 30, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: 33, x1: 39, speed: 1.1 },
    bark: ['Siksikan na naman.', 'May nawala sa biyahe kanina.', 'Bawat araw, mas kaunti ang bumababa.'],
  },
  {
    id: 'tsuper', look: 'tsuper', name: 'Manong Drayber', level: 'gitna', x: 41, y: 30, z: -2.4, talk: true, zr: 2,
    pose: 'sit', bark: ['14 pataas. 12 pababa.', 'Huwag ka nang magbilang.', 'Sino ba ang nagbabayad ng mga naiwan?'],
  },
  {
    id: 'manggagawa1', look: 'manggagawa1', name: 'Manggagawa', level: 'gitna', x: -33, y: 30, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: -36, x1: -30, speed: 1.2 },
    bark: ['Bukas na naman ang rotation.', 'Naglalambot ang pader kapag nag-aaway kami.', 'Uuwi na ako bago gabi.'],
  },
  {
    id: 'empleyado1', look: 'empleyado1', name: 'Empleyado', level: 'gitna', x: -44, y: 30, z: -4.4, talk: true, zr: 2.2, pose: 'sitType',
    bark: ['Isang tao na lang ang kasama ko.', 'May mga nawawala sa opisina.', 'Huwag kang magpaalam ng maaga.'],
  },
  {
    id: 'empleyado2', look: 'empleyado2', name: 'Empleyada', level: 'gitna', x: -39, y: 30, z: -4.4, talk: true, zr: 2.2, pose: 'sitType',
    bark: ['May listahan sa Records Room.', 'Sinabi nila, huwag kong basahin.', 'Gusto ko nang umuwi.'],
  },

  /* ------------------------------- TUKTOK ----------------------------- */
  {
    id: 'isabel', look: 'isabel', name: 'Isabel', level: 'tuktok', x: -24, y: 60, z: -3.4, talk: true, zr: 2.2,
    bark: ['Ang bintana ko ay pinta.', 'Naririnig ko kayo sa baba minsan.', 'Hindi ako makakalabas dito.'],
  },
  {
    id: 'belen', look: 'katulong', name: 'Yaya Belen', level: 'tuktok', x: -50, y: 60, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: -52, x1: -47, speed: 0.9 },
    bark: ['May anak akong naiwan sa court.', 'Liham... may liham akong dala.', 'Naglilinis ako dito nang limang taon.'],
  },
  {
    id: 'senora', look: 'senora', name: 'Señora Victoria', level: 'tuktok', x: -33, y: 60, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: -36, x1: -31, speed: 0.8 },
    bark: ['Ang hardin namin, perpekto.', 'Bakit ka nandito?', 'Walang problema dito sa itaas.'],
  },
  {
    id: 'senor', look: 'senor', name: 'Señor Enrique', level: 'tuktok', x: -14, y: 60, z: -1.4, talk: true,
    behaviour: { type: 'wander', x0: -16, x1: -12, speed: 0.8 },
    bark: ['Ganda ng araw, di ba?', 'Ang mga bulaklak dito, totoo.', 'Huwag kang tumingin sa salamin nang matagal.'],
  },
  {
    id: 'aurelio', look: 'aurelio', name: 'Don Aurelio', level: 'apex', x: 24, y: 82, z: -2.2, talk: true, zr: 2.6,
    bark: ['Naghihintay ako, Elias.', 'Ang upuan ay para sa iyo.', 'Ang buong tatsulok, umiikot para sa iyo.'],
  },
  {
    id: 'doktor', look: 'doktor', name: 'Dr. Almira', level: 'lab', x: -44, y: 47, z: -3.4, talk: true, zr: 2.2, pose: 'work',
    bark: ['Huwag kang magtagal dito.', 'Ang protocol PANTAY, hindi para sa iyo.', 'Si Ramon? Nasa malalim.'],
  },
  {
    id: 'teknisyan', look: 'teknisyan', name: 'Teknisyan', level: 'lab', x: -50, y: 47, z: -1.6, talk: true,
    behaviour: { type: 'wander', x0: -52, x1: -47, speed: 1.0 },
    bark: ['Nagugutom na naman ito.', 'Bawat rotation, may nawawala.', 'Hindi ko na sigurado kung tao pa ang pinakain natin.'],
  },
  {
    id: 'tatay_tuktok', look: 'tatay_alipin', name: 'Tatay', level: 'tuktok', x: 14, y: 60, z: -1.4, talk: false, pose: 'idle',
    when: (g) => !!g.state.flags.tataySpotted && !g.state.flags.tatayCaught,
    behaviour: { type: 'wander', x0: 12, x1: 18, speed: 0.9 },
  },
];

for (const def of NPC_DEFS) {
  if (!def.name) def.name = def.id;
  if (def.behaviour?.type === 'wander' && def.behaviour.x0 > def.behaviour.x1) {
    [def.behaviour.x0, def.behaviour.x1] = [def.behaviour.x1, def.behaviour.x0];
  }
}
