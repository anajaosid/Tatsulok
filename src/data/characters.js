// Looks, names and roles of everyone in the triangle.

const SKIN = { a: '#b77b55', b: '#a96e4a', c: '#c68a62', d: '#d49b72', e: '#93603f', f: '#e5b48e', g: '#eec3a0' };

export const LOOKS = {
  elias: { name: 'Elias', skin: SKIN.a, hair: 'messy', hairColor: '#1b1411', top: '#4f6b8f', topType: 'tee', bottom: '#3a3a45', bottomType: 'pants', shoes: 'shoes', shoeColor: '#2a211d', acc: ['backpack'], bagColor: '#6e5c3b' },
  nanay: { name: 'Nanay Rosa', skin: SKIN.b, hair: 'bun', hairColor: '#2a201c', top: '#8a4f6d', topType: 'duster', pattern: '#e0c4d2', bottomType: 'shorts', shoes: 'slippers', shoeColor: '#7a3b52', age: 'mid', tired: true, mood: 'worried', build: 1.02, voice: 'nanay', scale: 0.95 },
  bea: { name: 'Bea', skin: SKIN.c, hair: 'ponytail', tieColor: '#e0a92a', hairColor: '#17110f', top: '#e0b23c', topType: 'dress', pattern: '#fff3c4', bottomType: 'shorts', shoes: 'slippers', shoeColor: '#d0526b', scale: 0.66, headScale: 1.28, age: 'child', voice: 'bea', mood: 'smile' },
  tatay: { name: 'Tatay Ramon', skin: SKIN.e, hair: 'short', hairColor: '#2c2624', top: '#6b6a55', topType: 'polo', bottom: '#43382c', shoes: 'shoes', mustache: '#2c2624', age: 'mid', tired: true, voice: 'tatay', build: 1.08, acc: ['towel'] },
  nena: { name: 'Aling Nena', skin: SKIN.c, hair: 'bun', hairColor: '#6d6560', top: '#b8524a', topType: 'blouse', bottom: '#4a3b52', bottomType: 'skirt', shoes: 'slippers', glasses: '#4a2f22', age: 'old', acc: ['apron', 'earrings'], apronColor: '#3f7462', build: 1.16, scale: 0.93, voice: 'nena', mood: 'smile' },
  kulas: { name: 'Mang Kulas', skin: SKIN.e, hair: 'bald', tufts: '#cfcac2', hairColor: '#cfcac2', top: '#d9d6cc', topType: 'sando', bottom: '#6a5236', bottomType: 'shorts', shoes: 'slippers', shoeColor: '#3a5a4a', age: 'old', stoop: 0.24, acc: ['towel'], build: 0.92, scale: 0.95, mood: 'sad', voice: 'kulas' },
  luz: { name: 'Kapitana Luz', skin: SKIN.a, hair: 'bob', hairColor: '#241a17', top: '#e7e2d3', topType: 'polo', collar: '#2f6b52', bottom: '#2f3b4c', shoes: 'shoes', glasses: '#1e1e1e', lanyard: '#2f6b52', acc: ['clipboard', 'watch'], build: 1.05, scale: 0.96, voice: 'luz', mood: 'stern' },
  boyet: { name: 'Boyet', skin: SKIN.a, hair: 'buzz', hairColor: '#191310', top: '#b83a38', topType: 'jersey', accent: '#f3f0e8', bottom: '#2d3f63', bottomType: 'shorts', shoes: 'slippers', shoeColor: '#222222', voice: 'boyet', acc: ['towel'] },
  dodong: { name: 'Guwardiya Dodong', skin: SKIN.b, hair: 'short', hairColor: '#15100e', top: '#31496e', topType: 'uniform', bottom: '#1f2633', shoes: 'shoes', shoeColor: '#141414', mustache: '#1d1512', belt: '#111111', badge: true, acc: ['cap', 'watch'], accColor: '#1f2f4c', build: 1.12, voice: 'guard', mood: 'stern' },
  sebo: { name: 'Lolo Sebo', skin: SKIN.b, hair: 'short', hairColor: '#d8d3cb', top: '#7d8a6a', topType: 'polo', bottom: '#55483a', shoes: 'slippers', age: 'old', stoop: 0.3, acc: ['cane', 'salakot'], scale: 0.93, beard: '#d8d3cb', voice: 'sebo' },
  pacing: { name: 'Lola Pacing', skin: SKIN.c, hair: 'bun', hairColor: '#d6d1cb', top: '#5e6f8a', topType: 'duster', pattern: '#cfd8e8', bottomType: 'shorts', shoes: 'slippers', age: 'old', stoop: 0.28, scale: 0.9, voice: 'pacing', glasses: '#6a5a4a' },
  isko: { name: 'Mang Isko (Taho)', skin: SKIN.e, hair: 'short', hairColor: '#201815', top: '#2f7a54', topType: 'tee', bottom: '#4b4a42', bottomType: 'shorts', shoes: 'slippers', acc: ['cap', 'towel', 'tahoPole'], accColor: '#c9a23a', mustache: '#201815' },
  tindera: { name: 'Ate Marites', skin: SKIN.a, hair: 'ponytail', hairColor: '#1c1410', top: '#c9743a', topType: 'tee', bottom: '#3f4a5a', shoes: 'slippers', acc: ['apron'], apronColor: '#705a3a' },
  labandera: { name: 'Aling Cora', skin: SKIN.b, hair: 'bun', hairColor: '#2a201c', top: '#4f8a8a', topType: 'duster', bottomType: 'shorts', shoes: 'slippers', acc: ['bandana'], accColor: '#d2694c', build: 1.1, scale: 0.95 },
  tikboy: { name: 'Tikboy', skin: SKIN.e, hair: 'buzz', hairColor: '#16100d', top: '#3f8a5a', topType: 'jersey', bottom: '#333a48', bottomType: 'shorts', shoes: 'slippers', scale: 0.68, headScale: 1.26, age: 'child', voice: 'tikboy' },
  inday: { name: 'Inday', skin: SKIN.d, hair: 'bob', hairColor: '#1a1210', top: '#d0628a', topType: 'tee', stripes: '#ffd9e4', bottom: '#4a4a63', bottomType: 'shorts', shoes: 'slippers', scale: 0.62, headScale: 1.3, age: 'child' },
  obrero: { name: 'Kuya Ramil', skin: SKIN.e, hair: 'short', hairColor: '#17110e', top: '#c6682c', topType: 'tee', bottom: '#2f3947', shoes: 'shoes', acc: ['hardhat', 'towel'], build: 1.14 },
  tambay: { name: 'Mang Tonyo', skin: SKIN.a, hair: 'slick', hairColor: '#3b332f', top: '#8d8a7c', topType: 'sando', bottom: '#4d3f55', bottomType: 'shorts', shoes: 'slippers', build: 1.2, mustache: '#3b332f' },
  estudyante: { name: 'Estudyante', skin: SKIN.c, hair: 'short', hairColor: '#130f0d', top: '#e8e8e4', topType: 'uniform', bottom: '#2a3454', shoes: 'shoes', acc: ['backpack'], bagColor: '#7a2f3a', scale: 0.85, age: 'child' },
  nanay2: { name: 'Aling Liza', skin: SKIN.d, hair: 'long', hairColor: '#2a1c16', top: '#5f7fae', topType: 'blouse', bottom: '#3f3344', bottomType: 'skirt', shoes: 'slippers', acc: ['basket'], scale: 0.95 },

  // GITNA
  salcedo: { name: 'G. Salcedo', skin: SKIN.d, hair: 'sidepart', hairColor: '#1a1412', top: '#eef0f2', topType: 'suit', coat: '#2b2f3a', tie: '#8a1f2b', bottom: '#2b2f3a', shoes: 'shoes', shoeColor: '#111111', glasses: '#2a2a2a', acc: ['watch', 'folder'], build: 1.14, voice: 'manager', mood: 'smile' },
  rina: { name: 'Rina', skin: SKIN.c, hair: 'ponytail', hairColor: '#221813', top: '#9fb4c8', topType: 'polo', bottom: '#2f3340', bottomType: 'skirt', shoes: 'shoes', lanyard: '#2e5d94', tired: true, mood: 'worried', voice: 'rina', scale: 0.96 },
  marco: { name: 'Marco', skin: SKIN.d, hair: 'sidepart', hairColor: '#2a1d16', top: '#c9d8c8', topType: 'polo', tie: '#2f4f6f', bottom: '#3b3f4a', shoes: 'shoes', lanyard: '#2e5d94', tired: true, voice: 'marco' },
  dizon: { name: "Ma'am Dizon", skin: SKIN.a, hair: 'bun', hairColor: '#35251d', top: '#5a8a74', topType: 'blouse', bottom: '#3a3340', bottomType: 'skirt', shoes: 'shoes', glasses: '#7a3b2a', age: 'mid', voice: 'dizon', acc: ['folder'], scale: 0.96 },
  ong: { name: 'Gng. Ong', skin: SKIN.f, hair: 'bob', hairColor: '#3a1f18', top: '#7a2f7a', topType: 'blouse', pattern: '#e8b8e8', bottom: '#2d2230', bottomType: 'skirt', shoes: 'shoes', acc: ['earrings', 'necklace'], build: 1.18, scale: 0.94, voice: 'ong', mood: 'stern', lips: '#a3243b' },
  joy: { name: 'Ate Joy', skin: SKIN.b, hair: 'short', hairColor: '#1e1512', top: '#d8943a', topType: 'tee', stripes: '#7a4a1a', bottom: '#44506a', shoes: 'slippers', acc: ['apron', 'bandana'], apronColor: '#8a3f3a', accColor: '#3f7a5a', voice: 'joy' },
  kolektor: { name: 'Kolektor', skin: SKIN.a, hair: 'slick', hairColor: '#0f0c0b', top: '#1f1f22', topType: 'jacket', coat: '#2a2320', shirt: '#7a2f2a', bottom: '#1f1f22', shoes: 'shoes', shoeColor: '#0f0f0f', build: 1.22, mustache: '#0f0c0b', mood: 'stern', acc: ['necklace', 'clipboard'], voice: 'kolektor' },
  guardg: { name: 'Seguridad', skin: SKIN.b, hair: 'short', hairColor: '#141010', top: '#3b3f46', topType: 'uniform', bottom: '#1b1e24', shoes: 'shoes', shoeColor: '#0c0c0c', belt: '#0c0c0c', badge: true, acc: ['cap'], accColor: '#22252b', build: 1.18, mood: 'stern', voice: 'guard' },
  opisyal: { name: 'G. Bautista', skin: SKIN.d, hair: 'slick', hairColor: '#4a4441', top: '#efe6d2', topType: 'barong', bottom: '#2a2a2e', shoes: 'shoes', shoeColor: '#141414', glasses: '#555555', age: 'mid', build: 1.2, voice: 'opisyal', mood: 'smile' },
  manggagawa1: { name: 'Manggagawa', skin: SKIN.c, hair: 'short', hairColor: '#1a1310', top: '#5d7688', topType: 'uniform', bottom: '#394452', shoes: 'shoes', acc: ['cap'], accColor: '#394452', tired: true },
  manggagawa2: { name: 'Manggagawa', skin: SKIN.a, hair: 'bun', hairColor: '#1a1310', top: '#5d7688', topType: 'uniform', bottom: '#394452', shoes: 'shoes', acc: ['bandana'], accColor: '#394452', tired: true, scale: 0.95 },
  empleyado1: { name: 'Empleyado', skin: SKIN.d, hair: 'sidepart', hairColor: '#211814', top: '#dfe6ee', topType: 'polo', tie: '#384a6a', bottom: '#333844', shoes: 'shoes', lanyard: '#2e5d94', tired: true },
  empleyado2: { name: 'Empleyada', skin: SKIN.c, hair: 'long', hairColor: '#2a1a14', top: '#e8dfe4', topType: 'blazer', coat: '#5a5f72', bottom: '#3a3f4e', bottomType: 'skirt', shoes: 'shoes', lanyard: '#2e5d94', scale: 0.96, tired: true },
  commuter: { name: 'Pasahero', skin: SKIN.a, hair: 'short', hairColor: '#171110', top: '#6f6a5a', topType: 'jacket', coat: '#55524a', bottom: '#33353c', shoes: 'shoes', acc: ['backpack'], bagColor: '#2f3a44', tired: true },
  tsuper: { name: 'Manong Drayber', skin: SKIN.e, hair: 'bald', tufts: '#7a746c', hairColor: '#7a746c', top: '#c7c2b0', topType: 'sando', bottom: '#4a4232', shoes: 'slippers', acc: ['towel', 'cap'], accColor: '#2f5f8a', build: 1.15, mustache: '#6a645c' },

  // TUKTOK
  aurelio: { name: 'Don Aurelio', skin: SKIN.f, hair: 'slick', hairColor: '#e8e4dc', top: '#fbf7ea', topType: 'suit', coat: '#f4efdf', tie: '#c9a227', shirt: '#ffffff', bottom: '#f1ebda', shoes: 'shoes', shoeColor: '#8a6a2a', mustache: '#e8e4dc', age: 'old', acc: ['cane', 'watch'], caneTop: '#e8c14a', uncanny: true, voice: 'don', build: 1.04 },
  isabel: { name: 'Isabel', skin: SKIN.g, hair: 'long', hairColor: '#24100f', top: '#8f6fd6', topType: 'dress', pattern: '#d9c6ff', bottomType: 'skirt', shoes: 'shoes', shoeColor: '#4a2f6a', acc: ['necklace', 'earrings'], mood: 'sad', voice: 'isabel', scale: 0.98 },
  senora: { name: 'Señora Victoria', skin: SKIN.g, hair: 'bun', hairColor: '#4a2418', top: '#ff5a4a', topType: 'dress', pattern: '#ffd0c4', shoes: 'shoes', shoeColor: '#b32a1f', acc: ['necklace', 'earrings'], uncanny: true, voice: 'senora' },
  senor: { name: 'Señor Enrique', skin: SKIN.f, hair: 'sidepart', hairColor: '#3a2a1a', top: '#ffffff', topType: 'suit', coat: '#0fa3a3', tie: '#ffd21f', bottom: '#f4f0e6', shoes: 'shoes', shoeColor: '#6a3f1f', uncanny: true, voice: 'senor' },
  rich1: { name: 'Residente', skin: SKIN.g, hair: 'bob', hairColor: '#c98a2a', top: '#ffd21f', topType: 'dress', pattern: '#fff2a8', shoes: 'shoes', shoeColor: '#d9a404', acc: ['earrings', 'headband'], accColor: '#e0457b', uncanny: true },
  rich2: { name: 'Residente', skin: SKIN.f, hair: 'slick', hairColor: '#1f1410', top: '#2f8fe0', topType: 'polo', collar: '#ffffff', bottom: '#f4f0e6', shoes: 'shoes', shoeColor: '#ffffff', uncanny: true, acc: ['watch'] },
  rich3: { name: 'Bata sa Tuktok', skin: SKIN.g, hair: 'bob', hairColor: '#6a3a1a', top: '#ff7ac0', topType: 'dress', pattern: '#ffffff', shoes: 'shoes', shoeColor: '#d0457b', scale: 0.64, headScale: 1.28, age: 'child', uncanny: true },
  hardinero: { name: 'Hardinero', skin: SKIN.e, hair: 'short', hairColor: '#1a1412', top: '#eef4ee', topType: 'uniform', bottom: '#2f8a4a', shoes: 'shoes', acc: ['salakot'], tired: true, mood: 'sad', voice: 'hardinero' },
  katulong: { name: 'Yaya Belen', skin: SKIN.b, hair: 'bun', hairColor: '#1c1411', top: '#f4f4f4', topType: 'duster', bottomType: 'shorts', shoes: 'slippers', shoeColor: '#f0f0f0', acc: ['apron'], apronColor: '#8fb8d8', tired: true, mood: 'sad', voice: 'belen', scale: 0.93 },
  doktor: { name: 'Dr. Almira', skin: SKIN.d, hair: 'bun', hairColor: '#20140f', top: '#cfe8ee', topType: 'labcoat', coat: '#f6f8f8', bottom: '#2f4652', shoes: 'shoes', shoeColor: '#e8e8e8', glasses: '#33667a', gloves: '#cfe8ee', acc: ['clipboard'], voice: 'doktor' },
  teknisyan: { name: 'Teknisyan', skin: SKIN.c, hair: 'buzz', hairColor: '#141010', top: '#cfe8ee', topType: 'labcoat', coat: '#e8eef0', bottom: '#2f4652', shoes: 'shoes', mask: '#dbe9ee', gloves: '#cfe8ee' },
  tatay_alipin: { name: 'Tatay Ramon', skin: SKIN.e, hair: 'long', hairColor: '#6d655e', top: '#6b6a55', topType: 'polo', bottom: '#43382c', shoes: 'bare', beard: '#6d655e', age: 'old', tired: true, stoop: 0.2, voice: 'tatay', mood: 'sad' },
};

export function look(id) {
  const l = LOOKS[id];
  if (!l) throw new Error(`unknown character ${id}`);
  return { id, ...l };
}
