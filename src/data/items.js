// Inventory items. Icons are tiny pixel drawings generated on a canvas.

export const ITEMS = {
  pandesal: { name: 'Pandesal', desc: 'Mainit pa kanina. Ibinabalik ang 25 Lakas.', use: 'heal', amount: 25, price: 10, icon: 'bread' },
  tubig: { name: 'Bote ng Tubig', desc: 'Ibinabalik ang 60 Hingal.', use: 'stamina', amount: 60, price: 10, icon: 'bottle' },
  noodles: { name: 'Cup Noodles', desc: 'Pagkain ng gipit. Ibinabalik ang 40 Lakas.', use: 'heal', amount: 40, price: 22, icon: 'cup' },
  bateria: { name: 'Baterya', desc: 'Para sa flashlight. Dagdag na 60%.', use: 'battery', amount: 60, price: 35, icon: 'battery' },
  lata: { name: 'Lata', desc: 'Walang laman. Pindutin ang Q para ihagis at lumikha ng ingay.', icon: 'can' },
  flashlight: { name: 'Flashlight ni Tatay', desc: 'Pindutin ang F para buksan o isara.', key: true, icon: 'torch' },
  gamot: { name: 'Gamot ni Nanay', desc: 'Para sa ubo niya. Hindi puwedeng laging ipagpaliban.', price: 90, icon: 'medicine' },
  susi_ikot: { name: 'Susi ng Ikot', desc: 'Pihitang gawa ni Tatay. Kayang paikutin ang ilang bahagi ng tatsulok.', key: true, icon: 'crank' },
  clearance: { name: 'Barangay Clearance', desc: 'Pahintulot na umakyat sa Gitna. May pirma at tatak.', key: true, icon: 'paper' },
  fake_pass: { name: 'Pekeng Pass', desc: 'Gawa ni Boyet. Karton, tinta, at pag-asa. Delikado kapag sinuring mabuti.', key: true, icon: 'paper' },
  relief: { name: 'Relief Pack', desc: 'Bigas, sardinas, noodles. Para sa mga bahay sa listahan ni Kapitana.', icon: 'box' },
  gumamela: { name: 'Gumamela', desc: 'Tunay na bulaklak. Pulang-pula. Buhay.', key: true, icon: 'flower' },
  drawing: { name: 'Guhit ni Bea', desc: '"Ang lihim na hagdan, Kuya." May arrow sa likod ng labahan.', key: true, icon: 'drawing' },
  baterya_radyo: { name: 'Baterya ng Radyo', desc: 'Para sa lumang radyo ni Mang Kulas.', key: true, icon: 'battery' },
  litrato: { name: 'Mga Litrato ni Lola Pacing', desc: 'Kupas na. Isang pamilyang buo pa.', key: true, icon: 'photo' },
  photo: { name: 'Litrato ng Pamilya', desc: 'Naka-smile kayo lahat — noong may araw pa.', key: true, icon: 'photo' },
  file_tatay: { name: 'File ni Tatay', desc: '"DELA CRUZ, RAMON — LUMIPAT." May pulang tatak: PANTAY.', key: true, icon: 'folder' },
  listahan: { name: 'Listahan ng Relokasyon', desc: 'Kopya ng listahan ni Salcedo. Kasama sa dulo ang inyong apelyido.', key: true, icon: 'folder' },
  imbitasyon: { name: 'Imbitasyon ni Don Aurelio', desc: 'Gintong papel. "Inaasahan ka sa Tuktok."', key: true, icon: 'card' },
  access_card: { name: 'Access Card', desc: 'Bumubukas ng mga pintuan sa Tuktok.', key: true, icon: 'card' },
  liham: { name: 'Liham ni Yaya Belen', desc: 'Para sa anak niyang naiwan sa Ibaba.', key: true, icon: 'paper' },
  frequency: { name: 'Papel: 104.3', desc: 'Sulat-kamay ni Tatay: "Lahat ng radyo. Iisang tinig. 104.3"', key: true, icon: 'paper' },
  tape_1: { name: 'Teyp ni Tatay #1', desc: 'Cassette. Sulat: "Para kay Elias."', key: true, use: 'tape', icon: 'tape' },
  tape_2: { name: 'Teyp ni Tatay #2', desc: 'Cassette. Sulat: "Pundasyon."', key: true, use: 'tape', icon: 'tape' },
  tape_3: { name: 'Teyp ni Tatay #3', desc: 'Cassette. Sulat: "Ang Pag-ikot."', key: true, use: 'tape', icon: 'tape' },
  tape_4: { name: 'Teyp ni Tatay #4', desc: 'Cassette. Sulat: "Tuktok."', key: true, use: 'tape', icon: 'tape' },
  tape_5: { name: 'Teyp ni Tatay #5', desc: 'Cassette. Sulat: "Gising."', key: true, use: 'tape', icon: 'tape' },
};

const ART = {
  bread: (p) => { p('#a86b32', 2, 6, 12, 7); p('#d99b52', 3, 5, 10, 6); p('#f0c27a', 5, 6, 3, 2); },
  bottle: (p) => { p('#cfe8ff', 6, 4, 4, 11); p('#4aa3df', 6, 8, 4, 7); p('#1f5f99', 6, 2, 4, 2); p('#ffffff', 7, 5, 1, 8); },
  cup: (p) => { p('#e74c3c', 4, 5, 8, 10); p('#ffffff', 4, 8, 8, 3); p('#f1c40f', 3, 4, 10, 2); p('#cccccc', 6, 1, 1, 2); p('#cccccc', 9, 2, 1, 2); },
  battery: (p) => { p('#2c3e50', 5, 3, 6, 12); p('#f39c12', 5, 9, 6, 6); p('#bdc3c7', 7, 1, 2, 2); p('#ffffff', 6, 5, 1, 3); },
  can: (p) => { p('#95a5a6', 4, 3, 8, 11); p('#c0392b', 4, 6, 8, 5); p('#ecf0f1', 5, 3, 1, 11); },
  torch: (p) => { p('#555f66', 2, 7, 8, 4); p('#7f8c8d', 10, 6, 3, 6); p('#f9e79f', 13, 6, 1, 6); p('#c0392b', 4, 6, 2, 1); },
  medicine: (p) => { p('#ecf0f1', 4, 4, 8, 11); p('#2e86c1', 4, 2, 8, 2); p('#e74c3c', 7, 7, 2, 6); p('#e74c3c', 5, 9, 6, 2); },
  crank: (p) => { p('#b08d57', 2, 7, 10, 2); p('#b08d57', 10, 3, 2, 6); p('#8a6a3e', 10, 2, 4, 2); p('#c0392b', 1, 6, 3, 4); },
  paper: (p) => { p('#f4ecd8', 3, 2, 10, 13); p('#6b6b6b', 5, 5, 6, 1); p('#6b6b6b', 5, 7, 6, 1); p('#6b6b6b', 5, 9, 4, 1); p('#c0392b', 9, 11, 3, 3); },
  box: (p) => { p('#b9824d', 2, 5, 12, 10); p('#d7a56d', 2, 5, 12, 3); p('#8a5a2e', 7, 5, 2, 10); },
  flower: (p) => { p('#e8192c', 4, 3, 8, 8); p('#ff5562', 6, 2, 4, 10); p('#ffd21f', 7, 5, 2, 5); p('#2e8b3a', 7, 11, 2, 5); },
  drawing: (p) => { p('#fdf8e6', 2, 2, 12, 12); p('#f5b041', 10, 3, 3, 3); p('#c0392b', 4, 10, 2, 2); p('#2e86c1', 6, 8, 2, 2); p('#27ae60', 8, 6, 2, 2); },
  photo: (p) => { p('#e9e1cf', 2, 3, 12, 10); p('#8a7660', 3, 4, 10, 8); p('#4a3b2c', 5, 6, 2, 5); p('#4a3b2c', 9, 7, 2, 4); },
  folder: (p) => { p('#c99a4a', 2, 4, 12, 10); p('#e6b86a', 2, 6, 12, 8); p('#c99a4a', 2, 2, 5, 2); p('#c0392b', 8, 9, 4, 3); },
  card: (p) => { p('#d4ac0d', 2, 4, 12, 8); p('#f9e79f', 3, 5, 10, 6); p('#7d6608', 4, 7, 4, 3); },
  tape: (p) => { p('#2b2b2b', 1, 4, 14, 9); p('#e8e2d0', 3, 5, 10, 4); p('#7a7a7a', 4, 6, 2, 2); p('#7a7a7a', 10, 6, 2, 2); p('#c0392b', 3, 9, 10, 1); },
};

const cache = new Map();

export function itemIcon(id) {
  const kind = ITEMS[id]?.icon || 'box';
  if (cache.has(kind)) return cache.get(kind);
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  (ART[kind] || ART.box)((color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  });
  const url = c.toDataURL('image/png');
  cache.set(kind, url);
  return url;
}
