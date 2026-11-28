export interface AlgeriaWilaya {
  code: string;
  name: string;
  baladias: string[];
}

export const ALGERIA_WILAYAS: AlgeriaWilaya[] = [
  { code: '01', name: 'Adrar', baladias: ['Adrar', 'Reggane', 'Tamest', 'Tsabit', 'Zaouiet Kounta', 'Fenoughil', 'In Zghmir'] },
  { code: '02', name: 'Chlef', baladias: ['Chlef', 'Ténès', 'Oued Fodda', 'Boukadir', 'El Karimia', 'Chettia', 'Sendjas', 'Ain Merane'] },
  { code: '03', name: 'Laghouat', baladias: ['Laghouat', 'Ksar El Hirane', 'Hassi R\'Mel', 'Ain Madhi', 'Sidi Makhlouf', 'Tadjemout'] },
  { code: '04', name: 'Oum El Bouaghi', baladias: ['Oum El Bouaghi', 'Ain Beida', 'Ain M\'lila', 'Ain Fakroun', 'Sigus', 'Meskiana'] },
  { code: '05', name: 'Batna', baladias: ['Batna', 'Ain Touta', 'Arris', 'Merouana', 'N\'Gaous', 'Tazoult', 'Timgad', 'Seriana'] },
  { code: '06', name: 'Béjaïa', baladias: ['Béjaïa', 'Akbou', 'El Kseur', 'Amizour', 'Sidi Aich', 'Tichy', 'Aokas', 'Kherrata', 'Tazmalt'] },
  { code: '07', name: 'Biskra', baladias: ['Biskra', 'Tolga', 'Sidi Okba', 'Zeribet El Oued', 'Ourlal', 'Djemorah', 'Foughala'] },
  { code: '08', name: 'Béchar', baladias: ['Béchar', 'Kenadsa', 'Abadla', 'Taghit', 'Lahmar', 'Beni Ounif'] },
  { code: '09', name: 'Blida', baladias: ['Blida', 'Boufarik', 'Ouled Yaich', 'El Affroun', 'Mouzaia', 'Larbaa', 'Meftah', 'Bougara', 'Chréa'] },
  { code: '10', name: 'Bouira', baladias: ['Bouira', 'Lakhdaria', 'Sour El Ghozlane', 'M\'Chedallah', 'Ain Bessem', 'Kadiria', 'Bechloul'] },
  { code: '11', name: 'Tamanrasset', baladias: ['Tamanrasset', 'Abalessa', 'Ideles', 'Tazrouk', 'In Amguel'] },
  { code: '12', name: 'Tébessa', baladias: ['Tébessa', 'Cheria', 'El Aouinet', 'Ouenza', 'Morsott', 'Hammamet', 'Negrine'] },
  { code: '13', name: 'Tlemcen', baladias: ['Tlemcen', 'Maghnia', 'Ghazaouet', 'Remchi', 'Mansourah', 'Chetouane', 'Sebdou', 'Nedroma', 'Hennaya'] },
  { code: '14', name: 'Tiaret', baladias: ['Tiaret', 'Frenda', 'Sougueur', 'Mahdia', 'Ain Deheb', 'Medroussa', 'Rahouia'] },
  { code: '15', name: 'Tizi Ouzou', baladias: ['Tizi Ouzou', 'Azazga', 'Draa El Mizan', 'Larbaa Nath Irathen', 'Tigzirt', 'Boghni', 'Ain El Hammam', 'Azeffoun'] },
  { code: '16', name: 'Alger', baladias: ['Alger Centre', 'Bab El Oued', 'Hydra', 'El Biar', 'Kouba', 'Bir Mourad Rais', 'Cheraga', 'Draria', 'Bab Ezzouar', 'Rouiba', 'Zeralda', 'Dar El Beida', 'Hussein Dey', 'Dely Ibrahim'] },
  { code: '17', name: 'Djelfa', baladias: ['Djelfa', 'Hassi Bahbah', 'Charef', 'Dar Chioukh', 'Ain El Ibel', 'Faidh El Botma'] },
  { code: '18', name: 'Jijel', baladias: ['Jijel', 'El Milia', 'Taher', 'El Aouana', 'Ziama Mansouriah', 'Chekfa', 'Texenna'] },
  { code: '19', name: 'Sétif', baladias: ['Sétif', 'El Eulma', 'Ain Oulmene', 'Bougaa', 'Ain Azel', 'Djemila', 'Salah Bey', 'Ain Arnat'] },
  { code: '20', name: 'Saïda', baladias: ['Saïda', 'Ain El Hadjar', 'Youb', 'Sidi Boubekeur', 'El Hassasna', 'Ouled Khaled'] },
  { code: '21', name: 'Skikda', baladias: ['Skikda', 'Azzaba', 'Collo', 'El Harrouch', 'Tamalous', 'Ben Azzouz', 'Ramdane Djamel'] },
  { code: '22', name: 'Sidi Bel Abbès', baladias: ['Sidi Bel Abbès', 'Telagh', 'Sfissef', 'Ben Badis', 'Ain El Berd', 'Tessala', 'Ras El Ma'] },
  { code: '23', name: 'Annaba', baladias: ['Annaba', 'El Bouni', 'El Hadjar', 'Sidi Amar', 'Berrahal', 'Seraidi', 'Ain Berda'] },
  { code: '24', name: 'Guelma', baladias: ['Guelma', 'Oued Zenati', 'Bouchegouf', 'Hammam Debagh', 'Heliopolis', 'Ain Makhlouf'] },
  { code: '25', name: 'Constantine', baladias: ['Constantine', 'El Khroub', 'Ain Smara', 'Didouche Mourad', 'Hamma Bouziane', 'Zighoud Youcef', 'Ibn Ziad'] },
  { code: '26', name: 'Médéa', baladias: ['Médéa', 'Berrouaghia', 'Tablat', 'Ain Boucif', 'Ouzera', 'Beni Slimane', 'Seghouane'] },
  { code: '27', name: 'Mostaganem', baladias: ['Mostaganem', 'Ain Tedles', 'Sidi Ali', 'Mazagran', 'Kheir Eddine', 'Hassi Mameche', 'Achaacha'] },
  { code: '28', name: 'M\'Sila', baladias: ['M\'Sila', 'Sidi Aissa', 'Magra', 'Ain El Melh', 'Berhoum', 'Hammam Dalaa', 'Chellal'] },
  { code: '29', name: 'Mascara', baladias: ['Mascara', 'Sig', 'Mohammadia', 'Tighennif', 'Ghriss', 'Bouhanifia', 'Oued El Abtal'] },
  { code: '30', name: 'Ouargla', baladias: ['Ouargla', 'Hassi Messaoud', 'Rouissat', 'Sidi Khouiled', 'N\'Goussa', 'Ain Beida'] },
  { code: '31', name: 'Oran', baladias: ['Oran', 'Bir El Djir', 'Es Senia', 'Arzew', 'Ain El Turk', 'Gdyel', 'Sidi Chami', 'Mers El Kebir', 'Boutlelis'] },
  { code: '32', name: 'El Bayadh', baladias: ['El Bayadh', 'Bougtob', 'Brezina', 'Boualem', 'Rogassa', 'Chellala'] },
  { code: '33', name: 'Illizi', baladias: ['Illizi', 'In Amenas', 'Bordj Omar Driss', 'Debdeb'] },
  { code: '34', name: 'Bordj Bou Arréridj', baladias: ['Bordj Bou Arréridj', 'Ras El Oued', 'El Achir', 'Mansourah', 'Medjana', 'Bordj Ghedir'] },
  { code: '35', name: 'Boumerdès', baladias: ['Boumerdès', 'Boudouaou', 'Dellys', 'Bordj Menaiel', 'Khemis El Khechna', 'Thenia', 'Corso', 'Tidjelabine'] },
  { code: '36', name: 'El Tarf', baladias: ['El Tarf', 'El Kala', 'Ben M\'Hidi', 'Besbes', 'Drean', 'Bouteldja'] },
  { code: '37', name: 'Tindouf', baladias: ['Tindouf', 'Oum El Assel'] },
  { code: '38', name: 'Tissemsilt', baladias: ['Tissemsilt', 'Theniet El Had', 'Lardjem', 'Bordj Bou Naama', 'Khemisti'] },
  { code: '39', name: 'El Oued', baladias: ['El Oued', 'Guemar', 'Robbah', 'Debila', 'Bayadha', 'Reguiba', 'Taleb Larbi'] },
  { code: '40', name: 'Khenchela', baladias: ['Khenchela', 'Kais', 'El Hamma', 'Chechar', 'Babar', 'Ouled Rechache'] },
  { code: '41', name: 'Souk Ahras', baladias: ['Souk Ahras', 'Sedrata', 'M\'Daourouch', 'Taoura', 'Mechroha', 'Haddada'] },
  { code: '42', name: 'Tipaza', baladias: ['Tipaza', 'Koléa', 'Cherchell', 'Bou Ismail', 'Fouka', 'Hadjout', 'Gouraya', 'Sidi Amar'] },
  { code: '43', name: 'Mila', baladias: ['Mila', 'Chelghoum Laid', 'Ferdjioua', 'Tadjenanet', 'Oued Athmania', 'Grarem Gouga'] },
  { code: '44', name: 'Aïn Defla', baladias: ['Aïn Defla', 'Khemis Miliana', 'Miliana', 'El Attaf', 'Djelida', 'Rouina', 'El Abadia'] },
  { code: '45', name: 'Naâma', baladias: ['Naâma', 'Mecheria', 'Ain Sefra', 'Tiout', 'Asla', 'Moghrar'] },
  { code: '46', name: 'Aïn Témouchent', baladias: ['Aïn Témouchent', 'Beni Saf', 'Hammam Bou Hadjar', 'El Malah', 'El Amria', 'Oulhaca El Gheraba'] },
  { code: '47', name: 'Ghardaïa', baladias: ['Ghardaïa', 'Metlili', 'Berriane', 'El Guerrara', 'Bounoura', 'Zelfana', 'Daya Ben Dahoua'] },
  { code: '48', name: 'Relizane', baladias: ['Relizane', 'Oued Rhiou', 'Mazouna', 'Sidi M\'Hamed Ben Ali', 'Yellel', 'Zemmora', 'Ammi Moussa'] },
  { code: '49', name: 'Timimoun', baladias: ['Timimoun', 'Charouine', 'Aougrout', 'Tinerkouk', 'Ouled Said', 'Metarfa'] },
  { code: '50', name: 'Bordj Badji Mokhtar', baladias: ['Bordj Badji Mokhtar', 'Timiaouine'] },
  { code: '51', name: 'Ouled Djellal', baladias: ['Ouled Djellal', 'Sidi Khaled', 'Doucen', 'Besbes', 'Chaiba'] },
  { code: '52', name: 'Béni Abbès', baladias: ['Béni Abbès', 'Kerzaz', 'El Ouata', 'Ouled Khodeir', 'Igli', 'Tabelbala'] },
  { code: '53', name: 'In Salah', baladias: ['In Salah', 'In Ghar', 'Foggaret Ezzoua'] },
  { code: '54', name: 'In Guezzam', baladias: ['In Guezzam', 'Tin Zaouatine'] },
  { code: '55', name: 'Touggourt', baladias: ['Touggourt', 'Temacine', 'Megarine', 'Taibet', 'El Hadjira', 'Nezla', 'Tebesbest'] },
  { code: '56', name: 'Djanet', baladias: ['Djanet', 'Bordj El Haouas'] },
  { code: '57', name: 'El M\'Ghair', baladias: ['El M\'Ghair', 'Djamaa', 'Still', 'Sidi Amrane', 'M\'Rara', 'Oum Touyour'] },
  { code: '58', name: 'El Meniaa', baladias: ['El Meniaa', 'Hassi Gara', 'Hassi Fehal'] },
  { code: '59', name: 'Aflou', baladias: ['Aflou', 'Sebgag', 'Sidi Bouzid', 'Oued Morra', 'Oued M\'Zi', 'El Ghicha'] },
  { code: '60', name: 'Barika', baladias: ['Barika', 'M\'Doukal', 'Bitam', 'Azil Abdelkader', 'Djezzar', 'Metkaouak'] },
  { code: '61', name: 'El Kantara', baladias: ['El Kantara', 'Ain Zaatout', 'El Outaya', 'Branis'] },
  { code: '62', name: 'Bir El Ater', baladias: ['Bir El Ater', 'El Ogla El Malha', 'Oum Ali', 'Safsaf El Ouesra'] },
  { code: '63', name: 'El Aricha', baladias: ['El Aricha', 'El Gor', 'Sidi Djillali', 'Beni Boussaid'] },
  { code: '64', name: 'Ksar Chellala', baladias: ['Ksar Chellala', 'Zmalet El Emir Abdelkader', 'Serghine', 'Rechaiga'] },
  { code: '65', name: 'Aïn Ouessara', baladias: ['Aïn Ouessara', 'Guernini', 'Sidi Ladjel', 'El Khemis', 'Birine'] },
  { code: '66', name: 'Messaad', baladias: ['Messaad', 'Deldoul', 'Selmana', 'Sed Rahal', 'Guettara', 'Amourah'] },
  { code: '67', name: 'Ksar El Boukhari', baladias: ['Ksar El Boukhari', 'Saneg', 'Meftaha', 'Oulad Anteur', 'Boghar', 'Aziz'] },
  { code: '68', name: 'Bou Saâda', baladias: ['Bou Saâda', 'El Hamel', 'Oultem', 'Tamsa', 'Maarif', 'Sidi Ameur'] },
  { code: '69', name: 'El Abiodh Sidi Cheikh', baladias: ['El Abiodh Sidi Cheikh', 'Ain El Orak', 'Arbaouat', 'Boussemghoun', 'Krakda'] },
];

export function getWilayaByCode(code: string): AlgeriaWilaya | undefined {
  const normalized = code.trim().padStart(2, '0');
  return ALGERIA_WILAYAS.find((w) => w.code === normalized);
}

export function getBaladiasForWilaya(code: string): string[] {
  return getWilayaByCode(code)?.baladias ?? [];
}

export function isValidWilayaAndBaladia(wilayaCode: string, baladia: string): boolean {
  const w = getWilayaByCode(wilayaCode);
  if (!w) return false;
  return w.baladias.includes(baladia.trim());
}
