// Main and optional quests. Each stage: objective text + optional world marker.

export const QUESTS = {
  m1: {
    title: 'Isang Karaniwang Umaga', main: true, act: 'IBABA',
    stages: [
      { text: 'Kausapin si Nanay.', at: [-13.4, 0] },
      { text: 'Mag-igib ng tubig sa Igiban ng Bayan (kanluran). Bumili rin ng gamot kay Aling Nena.', at: [-28, 0] },
      { text: 'Iuwi ang tubig kay Nanay.', at: [-13.4, 0] },
      { text: 'Pakinggan ang radyo sa bahay.', at: [-14.4, 0] },
    ],
  },
  m2: {
    title: 'Pahintulot', main: true, act: 'IBABA',
    stages: [
      { text: 'Kumuha ng pahintulot para makaakyat. Magtanong sa Barangay Hall.', at: [-41, 0] },
      { text: 'Ipakita ang pahintulot kay Guwardiya Dodong sa paanan ng hagdan.', at: [33, 0] },
    ],
  },
  m3: {
    title: 'Ang Unang Akyat', main: true, act: 'IBABA',
    stages: [
      { text: 'Umakyat sa hagdan patungong Gitna.', at: [40, 8] },
      { text: 'Gumalaw ang hagdan! Hanapin ang pingga para ihanay ito.', at: [35, 15] },
      { text: 'Ituloy ang pag-akyat sa Gitna.', at: [40, 30] },
    ],
  },
  m4: {
    title: 'Trabaho sa Gitna', main: true, act: 'GITNA',
    stages: [
      { text: 'Hanapin ang tanggapan ng Montemayor Holdings (Sandigan Manpower).', at: [-4, 30] },
      { text: 'Ayusin ang mga file sa Records Room ng opisina.', at: [9, 30] },
      { text: 'Bumalik kay G. Salcedo.', at: [-9, 30] },
    ],
  },
  m5: {
    title: 'Ang Listahan', main: true, act: 'GITNA',
    stages: [
      { text: 'Pag-isipan ang alok ni G. Salcedo. Kausapin siya kapag handa ka na.', at: [-9, 30] },
      { text: 'Kunin ang kopya ng listahan sa Records Room nang hindi nahuhuli.', at: [9, 30] },
      { text: 'Bumaba sa Ibaba at balaan ang mga pamilya (Aling Nena, Mang Kulas, Lola Pacing).', at: [4, 0] },
    ],
  },
  m6: {
    title: 'Daan Patungong Tuktok', main: true, act: 'GITNA',
    stages: [
      { text: 'Maghanap ng paraan paakyat sa Tuktok: imbitasyon, ang susi ng ikot ni Tatay, o ang delivery ni Ate Joy.', at: [86, 30] },
    ],
  },
  m7: {
    title: 'Ang Nasa Likod ng Ganda', main: true, act: 'TUKTOK',
    stages: [
      { text: 'Hanapin ang bakas ni Tatay sa Tuktok. Magtanong sa mga tao.', at: [-28, 60] },
      { text: 'Pasukin ang pasilidad sa ilalim ng hardin.', at: [-48, 60] },
      { text: 'Hanapin si Tatay sa loob ng pasilidad.', at: [-50.3, 47] },
    ],
  },
  m8: {
    title: 'Ang Tugatog', main: true, act: 'TUKTOK',
    stages: [{ text: 'Umakyat sa Tugatog at harapin si Don Aurelio.', at: [24, 82] }],
  },

  /* optional */
  relief: { title: 'Relief Goods', act: 'IBABA', stages: [{ text: 'Ihatid ang relief pack kina Lola Pacing, Aling Cora, Mang Tonyo at Aling Liza.', at: [[20.4, 0], [78, 0], [-57, 0], [-66.5, 0]] }, { text: 'Bumalik kay Kapitana Luz.', at: [-41, 0] }] },
  kulas: {
    title: 'Ang Boses sa Radyo', act: 'IBABA',
    stages: [
      { text: 'Ihanap ng baterya ng radyo si Mang Kulas (mayroon kay Aling Nena).', at: [4, 0] },
      { text: 'Ibigay ang baterya kay Mang Kulas.', at: [17, 0] },
      { text: 'Sinusundan ni Mang Kulas ang boses. Hanapin siya sa Daanang Ilalim (kanluran).', at: [-108, 0] },
    ],
  },
  school: {
    title: 'Silid 6-B', act: 'IBABA',
    stages: [
      { text: 'May umiiyak daw sa lumang paaralan. Tingnan ang loob.', at: [-90, 0] },
      { text: 'Gamitin ang Susi ng Ikot sa pihitan para paikutin ang nakataas na silid.', at: [-83.6, 0] },
      { text: 'Pumasok sa Silid 6-B.', at: [-79.2, 0] },
    ],
  },
  gumamela: { title: 'Gumamela para kay Bea', act: 'IBABA', stages: [{ text: 'Humanap ng tunay na bulaklak para kay Bea. May bitak daw ng liwanag sa bahang guho (silangan).', at: [116, 0] }, { text: 'Ibigay ang gumamela kay Bea.', at: [-9.5, 0] }] },
  boyet: { title: 'Utang ni Boyet', act: 'IBABA', stages: [{ text: 'Sinisingil si Boyet ng Kolektor. Kausapin si Boyet o ang Kolektor.', at: [62, 0] }] },
  pacing: { title: 'Mga Litrato ni Lola Pacing', act: 'IBABA', stages: [{ text: 'Nasa nakatagilid na bahay sa eskinita ang mga litrato. Paikutin ang bahay.', at: [23, 0] }, { text: 'Ibalik ang mga litrato kay Lola Pacing.', at: [20, 0] }] },
  rina: { title: 'Pasanin ni Rina', act: 'GITNA', stages: [{ text: 'Kailangan ni Rina ng ₱300 para sa anak niya, o ng taong sasalo sa trabaho niya.', at: [-4.6, 30] }] },
  joy: { title: 'Permit ni Ate Joy', act: 'GITNA', stages: [{ text: 'Binawi ang permit ni Ate Joy. Ayusin ang rekord sa Munisipyo (gabi man o araw).', at: [90, 30] }, { text: 'Ibalita kay Ate Joy.', at: [-62, 30] }] },
  dizon: { title: 'Ang Leksiyon', act: 'GITNA', stages: [{ text: 'Hinahanap ni Ma’am Dizon ang lumang lesson plan sa Silid 6-B ng paaralan sa Ibaba.', at: [-79, 0] }, { text: 'Ibigay kay Ma’am Dizon ang lesson plan.', at: [7.5, 30] }] },
  isabel: { title: 'Ang Gintong Kulungan', act: 'TUKTOK', stages: [{ text: 'Gusto ni Isabel makaalis. Kausapin siya.', at: [-24, 60] }, { text: 'Kunin ang susi ng gate sa silid ni Don Aurelio sa HQ.', at: [58, 60] }, { text: 'Ibigay kay Isabel ang daan palabas.', at: [-24, 60] }] },
  belen: { title: 'Liham ng Ina', act: 'TUKTOK', stages: [{ text: 'Ihatid ang liham ni Yaya Belen sa anak niyang si Inday sa court ng Ibaba.', at: [-60, 0] }, { text: 'Bumalik kay Yaya Belen kapag may sagot na si Inday.', at: [-50, 60] }] },
};
