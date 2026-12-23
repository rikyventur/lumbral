// Contenido del juego: luces, linajes, criaturas, ancestros y mentores.
// Los nombres que hayas cambiado en diseno.js tienen preferencia sobre los de aquí.
const LumbralData = ((T) => {
  const COLORS = ['amarillo', 'rojo', 'verde', 'azul', 'rosa'];
  const WILD = 'Caramelo Raro';
  const COLOR_NAMES = Object.fromEntries([...COLORS, WILD].map((c) => [c, T.luces[c].nombre]));
  const ORIGINAL = { linajes: {}, mentores: {}, ancestros: {} };
  const own = (group, id, def) => { ORIGINAL[group][id] = def; return T[group][id] || def; };

  const LINEAGES = {
    brasa: 'Brasa', oleaje: 'Oleaje', raiz: 'Raíz', tormenta: 'Tormenta', roca: 'Roca', pluma: 'Pluma',
    espora: 'Espora', luna: 'Luna', cristal: 'Cristal', niebla: 'Niebla', escarcha: 'Escarcha', duna: 'Duna',
    sombra: 'Sombra', hierro: 'Hierro', eco: 'Eco', seda: 'Seda', sol: 'Sol', hueso: 'Hueso',
  };
  for (const l of Object.keys(LINEAGES)) LINEAGES[l] = own('linajes', l, LINEAGES[l]);

  // Preparación según el número de jugadores.
  const SETUP = {
    2: { lights: 4, wilds: 5, ancestors: 3 },
    3: { lights: 5, wilds: 5, ancestors: 4 },
    4: { lights: 7, wilds: 5, ancestors: 5 },
  };

  // Una línea por familia: dibujo y, después, cada carta como «fase nombre linajes bono+puntos:coste».
  //   A ámbar · C coral · M musgo · N añil · V malva. Un * al final es la campana.
  //   'II Caracoral oleaje+duna N2:V1C2M4*' → fase II, bono añil, 2 puntos, campana; cuesta 1 malva, 2 coral y 4 musgo.
  // Cada carta evoluciona de la fase anterior de su línea. Si una fase se repite, la familia se bifurca.
  const FAMILIES = [
    // Tres fases
    ['cabra', 'I Nebuchivín niebla+espora V0:C1M1N2A1', 'II Nebuchivo niebla+espora A1:C3M2N2*', 'III Nebuchivarro niebla+espora N5:V7A3'],
    ['armadillo', 'I Silvimadín raiz+espora N0:C1M2', 'II Silvimadillo raiz+espora A2:C2M4N1*', 'III Silvimadillón raiz+espora A5:M3N7*'],
    ['escarabajo', 'I Silvibichín raiz A0:M2N1', 'II Silviélitro raiz V2:M3N5*', 'III Silvibarabajo raiz V5:C3N5A3'],
    ['ballena', 'I Igniballín brasa A0:C2M1', 'II Igniballena brasa V2:C5*', 'III Igniballenón brasa V5:M5N3A3'],
    ['bruma', 'I Fulgovelín tormenta N0:V1C1M1A2', 'II Fulgovelo tormenta C1:V2N3A2*', 'III Fulgovelón tormenta V4:C6M3N3'],
    ['cabra', 'I Cabrizo brasa C0:M3*', 'II Cabrasa brasa M2:V4C1A2*', 'III Machascua brasa+pluma M5:V3C7*'],
    ['buho', 'I Silvibuhín raiz C0:M1A2', 'II Silvibúho raiz A2:C1M4N2', 'III Silvibuhón raiz M5:V7A3'],
    ['cangrejo', 'I Sedipincín seda+espora C0:V1N1A2', 'II Sedicangro seda+espora V1:V2C2M3*', 'III Sedicangrejón seda+espora C4:M7N3'],
    ['ciervo', 'I Maricervín oleaje M0:V2C1*', 'II Mariciervo oleaje C2:V3N2A2', 'III Maricervazo oleaje A5:V3C5M3'],
    ['gato', 'I Fulgogatín tormenta N0:V2N2*', 'II Fulgogato tormenta A2:M5N3*', 'III Fulgogatazo tormenta C4:V3M6N3'],
    ['zorro', 'I Zorrilú brasa V0:C1N2*', 'II Zorrumbre brasa+hueso C2:M1N2A4*', 'III Zorralba brasa+hueso C5:V3A7'],
    ['zorro', 'I Fungizorrín espora+pluma N0:V2M2', 'II Fungizorro espora+pluma V1:C3M2A3*', 'III Fungizorrón espora+pluma N3:V5C3M3A3'],
    ['caracol', 'I Helicolín sol V0:M2A1', 'II Helicaracol sol A3:V3M3N3', 'III Helicaracolón sol+pluma V5:C3M3N5*'],
    ['sapo', 'I Ignisapín brasa A0:V2M2', 'II Ignisapo brasa N2:C5M3*', 'III Ignisapazo brasa N4:M7*'],
    ['cangrejo', 'I Pinzuelo oleaje N0:V1M2', 'II Caracoral oleaje+duna N2:V1C2M4*', 'III Arrecifauce oleaje+duna A5:V3M3N5'],
    ['oso', 'I Silviosín raiz C0:N2A2', 'II Silvioso raiz C2:V2M2N2A2', 'III Silviosazo raiz+duna V5:C3A7'],
    ['murcielago', 'I Fulgomurcín tormenta M0:C2N2', 'II Fulgomurcio tormenta V2:C1M2A4', 'III Fulgomurciagón tormenta M4:N7*'],
    ['medusa', 'I Ignimedín brasa V0:M2N2', 'II Ignimedusa brasa+hueso N2:V2C2M2A2*', 'III Ignimedusona brasa+hueso V5:M7A3'],
    ['medusa', 'I Gotusa tormenta N0:M2A2', 'II Medusola tormenta C1:M2N2A3*', 'III Medusomnia tormenta C3:V3M3N5A3'],
    ['ballena', 'I Ballenuca oleaje A0:C2M2*', 'II Ballenube oleaje A2:V1C2M2N2*', 'III Cetáurea oleaje+hierro M5:C7N3'],
    ['oso', 'I Osillo roca+duna N0:V2C2', 'II Osmusgo roca+duna V1:V2C2N2A2', 'III Osombra roca+sombra N5:C3A7'],
    ['buho', 'I Maribuhín oleaje V0:C1M1N1A1', 'II Maribúho oleaje C2:A5', 'III Maribuhón oleaje C5:N3A7*'],
    ['escarabajo', 'I Resinilla cristal M0:V2A2', 'II Ambárido cristal N2:V3C5', 'III Escarabámbar cristal M4:V6N3A3'],
    ['sapo', 'I Dunisapín duna+sombra A0:V1M1N3', 'II Dunisapo duna+sombra V2:N5', 'III Dunisapazo duna+sombra C4:V3N6A3'],
    ['armadillo', 'I Geodillo cristal+luna M0:C1N2A2*', 'II Armageoda cristal+luna N1:V2M3A3*', 'III Amatitán cristal+luna C4:V3N3A6', 'III Ostemadillón cristal+hueso V4:M3N6A3*'],
    ['escarabajo', 'I Fulgobichín tormenta+hierro V0:M2N2', 'II Fulgoélitro tormenta+hierro C1:M2N3A3', 'III Fulgobarabajo tormenta+hierro V4:M3N3A6*'],
    ['oso', 'I Ferriosín hierro+roca C0:M1N3A1', 'II Ferrioso hierro+roca M2:V3C5*', 'III Ferriosazo hierro+sombra A5:C3M7'],
    ['ballena', 'I Heliballín sol N0:V3A2', 'II Heliballena sol N2:V2C4*', 'III Heliballenón sol+pluma C5:V5N5'],
    ['cabra', 'I Dunichivín duna+roca M1:C2N3', 'II Dunichivo duna+roca A2:V5C3', 'III Dunichivarro duna+roca A4:C3M3N6'],
    ['zorro', 'I Ferrizorrín hierro+cristal V0:M1N1A2', 'II Ferrizorro hierro+cristal M2:V4N2A1', 'III Ferrizorrón hierro+cristal N5:V7C3'],
    ['sapo', 'I Setapo espora A0:C3', 'II Sapombra espora N1:V2C2M3', 'III Sapotente espora+duna N4:V4M6*'],
    ['caracol', 'I Helicito espora M0:V1C1N1A1', 'II Caracolmo espora C1:V2N3A2', 'III Caracolosal espora+duna V4:C2M6N3'],
    ['gato', 'I Ostegatín hueso A0:N1A2', 'II Ostegato hueso V2:M5*', 'III Ostegatazo hueso M4:V3C6A3'],
    ['cangrejo', 'I Nebupincín niebla V0:C1M3N1*', 'II Nebucangro niebla A2:C3M5', 'III Nebucangrejón niebla A4:V3C6M3'],
    ['medusa', 'I Dunimedín duna M0:V2C2N1', 'II Dunimedusa duna+sol C2:M3N5*', 'III Dunimedusona duna+sol C4:A7'],
    ['buho', 'I Buhín luna N0:V1C2M1A1', 'II Lechuna luna+pluma M1:C3N3A2*', 'III Granocturno luna+pluma M3:V3C3N3A5'],
    ['bruma', 'I Brumín hierro+niebla V0:C1M2N1*', 'II Neblumbra hierro+niebla C2:V5*', 'III Nebulón hierro+niebla N4:C3M3A6'],
    ['caracol', 'I Nebucolín niebla+brasa V0:C1M2N1', 'II Nebucaracol niebla+brasa N1:V2M3A3', 'III Nebucaracolón niebla+brasa A3:V3C5M3N3*'],
    ['murcielago', 'I Helimurcín sol A0:C2N1*', 'II Helimurcio hierro+sol M3:V3C3A3*', 'III Helimurciagón hierro+sol N5:V3C5M3'],
    ['murcielago', 'I Murmullo luna C0:M2N1A1', 'II Murciluna luna C1:V4M1A3*', 'III Vesperal luna M3:V5C3N3A3'],
    ['ciervo', 'I Sedicervín seda N0:V2A1', 'II Sediciervo seda A1:V3M3N2*', 'III Sedicervazo seda+pluma V3:C3M5N3A3'],
    ['armadillo', 'I Sedimadín seda+espora C0:M2A2', 'II Sedimadillo seda+espora M1:V3C2N3', 'III Sedimadillón seda+pluma A3:V3C5M3N3'],
    ['bruma', 'I Gelivelín escarcha V0:C3N1A1', 'II Gelivelo escarcha N1:V2C3A3*', 'III Gelivelón escarcha M3:V3C6N3A2'],
    ['ballena', 'I Sonoballín eco+luna M0:V1N1A3', 'II Sonoballena eco+luna V1:M3N4A1*', 'III Sonoballenón eco+luna C3:V5M3N3A3*'],
    ['cabra', 'I Gelichivín escarcha+duna N0:C2M2A1', 'II Gelichivo escarcha+duna M1:V3C2A2*', 'III Gelichivarro escarcha+duna A4:C7'],
    ['caracol', 'I Umbricolín sombra+sol N0:V1C1M2', 'II Umbricaracol sombra+sol N2:V2C1M4', 'III Umbricaracolón sombra+sol N5:C7M3*'],
    ['gato', 'I Gatrigo sol+duna M0:V2N1A1', 'II Espigarra sol+duna V2:C2M1N4*', 'III Melenoro sol+duna A5:C7N3'],
    ['zorro', 'I Helizorrín sol V0:C2M1N1', 'II Helizorro sol M2:M2N1A4', 'III Helizorrón sol V5:N7A3'],
    ['ciervo', 'I Brotín raiz M0:V2C1N1A1', 'II Cervástago raiz+sombra M2:N3A5', 'III Cornabosque sombra+raiz N4:M7'],
    // Dos fases
    ['cardenal', 'I Geliplumín escarcha M0:C1A2', 'II Gelipájaro escarcha M2:C2N4A1*'],
    ['pollo', 'I Ostepollín hueso N0:V1M3', 'II Ostegallo hueso+escarcha A2:C2M4N1*'],
    ['liebre', 'I Geliliebrín escarcha+sombra A0:V1C3M1', 'II Geliliebre sombra+escarcha V3:N6'],
    ['foca', 'I Petrifoquín roca+sol A0:N3', 'II Petrifoca roca+sol M3:A6*'],
    ['foca', 'I Foquil cristal M0:V1N2*', 'II Focuarzo cristal M1:V2C4A1'],
    ['camaleon', 'I Sedicamín seda+luna V0:M1A3', 'II Sedicamaleo seda+luna V1:C2M3N2A1*'],
    ['pollo', 'I Ignipollín brasa A0:V3', 'II Ignigallo brasa V3:M6*'],
    ['liebre', 'I Lebrillo tormenta V0:M1N3', 'II Liebrámpago tormenta M2:V5A3'],
    ['camaleon', 'I Ostecamín hueso+cristal C0:V3N1', 'II Ostecamaleo hueso+cristal M2:V1N2A4*'],
    ['liebre', 'I Fungiliebrín espora N0:V1A3', 'II Fungiliebre espora C2:V1N4A2*'],
    ['cardenal', 'I Vitriplumín cristal+luna C0:V1M1N1A2', 'II Vitripájaro cristal+luna V2:M2N4A1*'],
    ['medusa', 'I Petrimedín roca+escarcha M0:C1N3', 'II Petrimedusa roca+escarcha V2:C2N2A3'],
    ['ciervo', 'I Vitricervín cristal+pluma A0:V1N3', 'II Vitriciervo cristal+pluma N2:V2C4M1'],
    ['foca', 'I Sonofoquín eco+hueso N0:V3A1*', 'II Sonofoca eco+hueso N2:V4C1A2'],
    ['armadillo', 'I Ostemadín hueso C0:V3A1', 'II Ostemadillo hueso A1:V2C3N3'],
    ['bruma', 'I Sonovelín eco M0:M2A1*', 'II Sonovelo eco C2:V1M2A5'],
    ['buho', 'I Sedibuhín seda+oleaje C0:V1M1N1A1', 'II Sedibúho seda+oleaje M3:V6*'],
    ['pollo', 'I Sonopollín eco V0:C2A1', 'II Sonogallo eco N2:C2M5*'],
    ['gato', 'I Petrigatín roca+duna M1:C1A3', 'II Petrigato hierro+duna A3:V3C3N3*'],
    ['liebre', 'I Sediliebrín seda+pluma M1:C2N2', 'II Sediliebre seda+hierro C3:M3N3A3'],
    ['cangrejo', 'I Sonopincín eco+pluma N0:C2A2', 'II Sonocangro sol+pluma V3:C6*'],
    ['cardenal', 'I Petriplumín roca+oleaje M0:M1N2', 'II Petripájaro roca+oleaje A2:V5'],
    ['murcielago', 'I Ostemurcín hueso N0:C2M2A1*', 'II Ostemurcio hueso+hierro A3:C3M3N3'],
    ['camaleon', 'I Camaleve niebla C0:V1M2A1', 'II Camaleonda niebla M2:V3A5'],
    ['sapo', 'I Gelisapín escarcha+cristal A0:V3C1', 'II Gelisapo escarcha+cristal N2:V2C4M1'],
    ['camaleon', 'I Fungicamín espora+hueso V0:M1N1A3', 'II Fungicamaleo espora+hueso A2:V1C4M2*'],
    ['pollo', 'I Piolampo tormenta M0:C1N1A2', 'II Gallorrayo tormenta C2:V3N5*'],
    ['foca', 'I Silvifoquín raiz+luna N0:V2M1A1', 'II Silvifoca raiz+luna V1:C2M2N3*'],
    ['escarabajo', 'I Nebubichín niebla+raiz M0:N3A1', 'II Nebuélitro niebla+raiz C1:M2N2A3'],
    ['oso', 'I Umbriosín sombra A0:V2C2N1', 'II Umbrioso sombra N2:C5A3*'],
    ['medusa', 'I Sonomedín eco C0:V2M1', 'II Sonomedusa eco M2:C5N1A2*'],
    ['gato', 'I Silvigatín raiz N0:V1C3A1', 'II Silvigato raiz+hueso M2:V2N1A4*'],
    ['foca', 'I Nebufoquín niebla+pluma A0:V3C1*', 'II Nebufoca niebla+pluma C2:N5A3*'],
    ['caracol', 'I Ostecolín hueso C0:V3N1A1*', 'II Ostecaracol hueso N2:C3A5'],
    ['sapo', 'I Umbrisapín sombra+brasa V0:C1M1N3', 'II Umbrisapo sombra+brasa N2:V2C4A1*'],
    ['camaleon', 'I Silvicamín raiz+cristal C0:V2M1A2*', 'II Silvicamaleo raiz+cristal N2:C5*'],
    ['liebre', 'I Silviliebrín raiz A0:V3M1', 'II Silviliebre raiz C3:C3M3A3*'],
    ['bruma', 'I Silvivelín raiz+escarcha A0:C2N1', 'II Silvivelo raiz+escarcha C3:V3N3A3*'],
    ['cangrejo', 'I Umbripincín sombra+hueso V0:C3N1', 'II Umbricangro hueso+sombra V2:N5'],
    ['cardenal', 'I Plumirrojo brasa+duna V0:V1C1M1A1', 'II Cardenalba brasa+duna V3:C3N3A3'],
    ['murcielago', 'I Sedimurcín seda+duna V0:C1N3', 'II Sedimurcio seda+pluma C1:V1M2N3A2', 'II Nebumurcio seda+niebla A2:V2C2M2N2'],
    ['cabra', 'I Sedichivín seda+brasa N0:V1C1M2', 'II Sedichivo seda+brasa N3:V3C3M3*'],
    ['escarabajo', 'I Sonobichín eco+raiz A0:V1C1M3', 'II Sonoélitro eco+cristal V1:C2M4N2'],
    ['buho', 'I Petribuhín roca+oleaje C0:A3', 'II Petribúho roca+oleaje M2:V3A5'],
    ['oso', 'I Sediosín seda+pluma C0:N1A3', 'II Sedioso seda+pluma A2:M5'],
    ['pollo', 'I Umbripollín sombra+pluma N0:C3M1*', 'II Umbrigallo sombra+pluma N2:V2C4A1'],
    ['cardenal', 'I Nebuplumín niebla M0:V1C2A2', 'II Nebupájaro niebla V3:M5N2A2'],
    ['ciervo', 'I Fungicervín espora+oleaje V0:C2M2*', 'II Fungiciervo espora+sol M3:V3C3A3'],
    ['ballena', 'I Geliballín escarcha C0:M3A1', 'II Geliballena escarcha A1:V1M5*', 'II Nebuballena escarcha+niebla A1:C1M2N4*'],
    // De la fase I a la III, sin fase intermedia
    ['armadillo', 'I Marimadín oleaje C-1:N1', 'III Marimadillón oleaje A5:V4C7M4*'],
    ['zorro', 'I Sonozorrín eco V0:C1M1N1A1', 'III Sonozorrón eco N5:C3N3A5'],
    ['medusa', 'I Marimedín oleaje M-1:V1', 'III Marimedusona oleaje+pluma M5:V7C4A4*'],
    // Sueltas: no evolucionan
    ['bruma', 'I Vitrivelo cristal M1:V3N2'],
    ['gato', 'I Sedigato seda+roca M1:V4'],
    ['ciervo', 'I Geliciervo escarcha+pluma A1:M4'],
    ['escarabajo', 'I Mariélitro oleaje+roca C1:A4'],
    ['cardenal', 'I Maripájaro oleaje+espora N1:V1A3'],
    ['armadillo', 'I Fulgomadillo tormenta+niebla A1:V4'],
    ['caracol', 'I Fulgocaracol tormenta+hierro V1:N4'],
    ['murcielago', 'I Petrimurcio roca+cristal A1:V1C1M2N1*'],
    ['cabra', 'I Petrichivo roca+cristal C1:V2N2'],
    ['foca', 'I Ferrifoca hierro+luna A1:C4'],
    ['oso', 'I Fulgoso tormenta+sombra N1:V1C2'],
    ['cangrejo', 'I Fulgocangro tormenta+luna A1:V1C1M1N1'],
    ['buho', 'I Gelibúho escarcha C1:V1M2N2*'],
  ];

  const LETTER = { A: 'ambar', C: 'coral', M: 'musgo', N: 'anil', V: 'malva' };
  const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CARDS = {};
  FAMILIES.forEach(([art, ...forms], family) => {
    const cards = forms.map((line) => {
      const m = /^(I{1,3}) (\S+) (\S+) ([ACMNV])(-?\d):((?:[ACMNV]\d)+)(\*?)$/.exec(line);
      if (!m) throw new Error(`Carta mal escrita en data.js: ${line}`);
      const cost = {};
      for (const [, c, n] of m[6].matchAll(/([ACMNV])(\d)/g)) cost[LETTER[c]] = Number(n);
      const lineages = m[3].split('+');
      for (const l of lineages) if (!LINEAGES[l]) throw new Error(`Linaje desconocido en data.js: ${line}`);
      return { id: slug(m[2]), name: m[2], stage: m[1].length, lineages, color: LETTER[m[4]], points: Number(m[5]), cost, bell: m[7] === '*', art, family, from: null, to: [] };
    });
    for (const card of cards) {
      if (CARDS[card.id]) throw new Error(`Nombre repetido en data.js: ${card.name}`);
      const before = cards.filter((c) => c.stage < card.stage);
      if (before.length) {
        const prev = before.filter((c) => c.stage === Math.max(...before.map((x) => x.stage))).pop();
        card.from = prev.id; prev.to.push(card.id);
      }
      CARDS[card.id] = card;
    }
    // Las sueltas se dibujan con porte de joven, no de cría.
    // Toda la familia comparte tono; la segunda rama de una bifurcación toma el de su otro linaje.
    for (const card of cards) {
      const branch = cards.find((c) => c.stage === card.stage) !== card;
      card.tone = (branch && card.lineages.find((l) => l !== cards[0].lineages[0])) || cards[0].lineages[0];
    }
    for (const card of cards) card.look = cards.length === 1 ? 2 : card.stage;
  });

  // Ancestros: visitan a quien tiene los bonos que piden. No son capturas.
  const ANCESTORS = {};
  [
    ['Ferrumbre', 'hierro+cristal', 3, 'V3N3A3', 13],
    ['Marejona', 'oleaje', 4, 'C4M3', 2],
    ['Selenoc', 'oleaje', 3, 'M3N4', 8],
    ['Micelia', 'cristal', 4, 'V3C4', 3],
    ['Tronadora', 'cristal', 4, 'V3A4', 5],
    ['Ulmaria', 'cristal+raiz', 3, 'M3N3A3', 1],
    ['Aurorante', 'cristal', 3, 'V3C3M3', 10],
    ['Cuarzón', 'cristal', 4, 'N3A4', 6],
    ['Vendavala', 'raiz+pluma', 3, 'C3N3A3', 4],
    ['Candelaria', 'cristal+brasa', 3, 'V3C3N3', 0],
    ['Campanaria', 'eco+cristal', 3, 'V3M3A3', 11],
    ['Madrebruma', 'cristal', 3, 'C4N3', 9],
    ['Raigambre', 'sol+cristal', 3, 'M4A3', 12],
    ['Piedramadre', 'sol+cristal', 3, 'V4M3', 7],
  ].forEach(([name, lin, points, need, look]) => {
    const id = slug(name);
    ANCESTORS[id] = { id, name: own('ancestros', id, name), lineages: lin.split('+'), points, look, need: Object.fromEntries([...need.matchAll(/([ACMNV])(\d)/g)].map(([, c, n]) => [LETTER[c], Number(n)])) };
  });

  // Mentores: `need` se comprueba al fichar, `kin` son sus criaturas afines. Los efectos viven en engine.js.
  const L = LINEAGES; const spark = COLOR_NAMES[WILD];
  const kinText = (ids, word) => ids.map((id) => CARDS[id].name).join(` ${word} `);
  const MENTORS = {};
  const mentor = (id, name, job, m) => { const o = T.mentores[id] || {}; ORIGINAL.mentores[id] = { nombre: name, oficio: job }; MENTORS[id] = { id, name: o.nombre || name, job: o.oficio || job, kin: [], ...m }; };
  mentor('hugo', 'Hugo', 'Pregonero', { need: { lineage: ['eco'], amount: 2 },
    text: `Al capturar una criatura de linaje ${L.eco}, toma 2 luces a tu elección.`, final: `Al final, +1 por cada criatura de linaje ${L.eco} de tu equipo.` });
  mentor('vera', 'Vera', 'Fogonera', { need: { lineage: ['brasa'], team: 4 },
    text: 'Paga 1 luz menos al capturar una criatura de fase III.', ban: 'No puedes hacer la acción de tomar 2 luces iguales.' });
  mentor('nerea', 'Nerea', 'Buceadora', { need: { lineage: ['oleaje'], team: 3 },
    text: 'Puedes tomar 2 luces iguales si quedan 3 o más de ese color. Siempre que tomes 2 iguales con esta acción, toma hasta 2 más de un segundo color.' });
  mentor('roman', 'Román', 'Montaraz', { need: { lineage: ['raiz'], colors: 3 },
    text: 'Tras capturar o evolucionar, si te queda como máximo 1 luz, toma hasta 2 luces de colores distintos.' });
  mentor('ada', 'Ada', 'Relojera', { need: { lineage: ['tormenta'], team: 3, reserves: 1 }, kin: ['medusola', 'medusomnia'],
    text: `Paga 1 luz menos al capturar de tu reserva una criatura de 4 o más puntos. Con ${kinText(['medusola', 'medusomnia'], 'o')} en tu equipo, ahorra 2 en vez de 1.` });
  mentor('selma', 'Selma', 'Ermitaña', { need: { lineage: ['escarcha'], stage2: 1 }, kin: ['geliballena', 'nebuballena'],
    text: 'Paga 1 luz menos por criaturas de exactamente 2 puntos.', ban: 'No puedes capturar criaturas de fase III.', final: `Al final, +1 con ${kinText(['geliballena', 'nebuballena'], 'o')}.` });
  mentor('noa', 'Noa', 'Trapecista', { need: { lineage: ['hueso'], maxLights: 4 },
    text: `Captura gratis si el coste queda en 1 luz tras los descuentos, o en 1 o 2 si es de linaje ${L.hueso}.`, ban: `No puedes gastar ${spark}s.` });
  mentor('telmo', 'Telmo', 'Boticario', { need: { lineage: ['espora'], lineages: 3 },
    text: `Si capturas una criatura de linaje ${L.espora}, toma 2 luces a tu elección. Si no lo es y su color coincide con el de una ${L.espora} de tu equipo, toma 1.` });
  mentor('olmo', 'Olmo', 'Cartógrafo', { need: { lineage: ['duna'], team: 4 },
    text: 'Paga 1 luz menos por una criatura de fase II si ya tienes un bono del color que da.', ban: `No puedes capturar criaturas de linaje ${L.pluma}.` });
  mentor('iria', 'Iria', 'Cetrera', { need: { lineage: ['pluma'], noReserves: true },
    text: 'Cuando reserves una criatura, toma hasta 2 luces de colores distintos.', ban: 'Solo puedes tener 1 reserva.' });
  mentor('elias', 'Elías', 'Vidriero', { need: { lineage: ['cristal'], pair: 2 }, kin: ['petrichivo', 'petrimurcio'],
    text: `Al reservar, toma 1 luz extra. Cada ${spark} puede pagar 2 luces iguales.`, final: `Al final, +1 con ${kinText(['petrichivo', 'petrimurcio'], 'o')}.` });
  mentor('marta', 'Marta', 'Coleccionista', { need: { lineage: ['seda'], maxTeam: 5 }, kin: ['sedicervazo', 'sedimadillon'],
    final: `Al final, +1 por cada 2 criaturas de fase I, hasta 4. +1 adicional con ${kinText(['sedicervazo', 'sedimadillon'], 'o')}.` });
  mentor('bruno', 'Bruno', 'Cantero', { need: { lineage: ['roca'], colors: 3 }, kin: ['petrigatin', 'petrigato'],
    text: `Si ya tienes 2 bonos del color que da tu captura, paga 1 luz menos. Con ${kinText(['petrigatin', 'petrigato'], 'o')}, ahorra 2 en vez de 1.` });
  mentor('casilda', 'Casilda', 'Farera mayor', { need: { lineage: ['niebla'], reserves: 1 },
    text: `Tras capturar de tu reserva, toma 1 ${spark}.`, final: 'Al final, +2 si no tienes reservas.' });
  mentor('aldara', 'Aldara', 'Abanderada', { need: { lineage: ['sol'], stage2: 1 }, kin: ['helicaracolon'],
    final: `Al final, +2 por tu primera criatura de fase III y +1 por la segunda. +1 adicional con ${kinText(['helicaracolon'], '')}.` });
  mentor('gaspar', 'Gaspar', 'Contrabandista', { need: { lineage: ['sombra'], behind: true },
    text: 'Cada vez que hagas la acción de tomar luces, coge 1 luz extra del color que quieras.' });
  mentor('jacinta', 'Jacinta', 'Herrera', { need: { lineage: ['hierro'], team: 3 },
    text: 'Puedes guardar 13 fichas. Si al tomar luces acabas con 6 fichas o más, toma 1 luz extra.', final: 'Al final, +1 por cada 2 fichas, hasta 3.' });
  mentor('lia', 'Lía', 'Astrónoma', { need: { lineage: ['luna'], lineages: 4 },
    text: `Al tomar 3 luces distintas, puedes sustituir una de ellas por 1 ${spark}.` });
  mentor('ines', 'Inés', 'Campeona', { need: { lineage: ['duna', 'sol'], team: 4, lineages: 5, orKin: true }, kin: ['melenoro', 'ostemurcio'], champion: true,
    text: 'Paga 1 luz menos al capturar una fase III de dos linajes.', final: `Al final, +1 si tienes a ${kinText(['melenoro', 'ostemurcio'], 'o')}.` });
  mentor('leandro', 'Leandro', 'Campeón', { need: { lineage: ['brasa', 'tormenta'], team: 4, colors: 3, orKin: true }, kin: ['machascua', 'medusola'], champion: true,
    text: 'Paga 1 luz menos al capturar una criatura de 5 puntos.', final: `Al final, +1 por ${CARDS.machascua.name} y +1 por ${CARDS.medusola.name}.` });
  mentor('dario', 'Darío', 'Titiritero', { need: { lineages: 8 },
    ban: 'No puedes reservar.', final: 'Al final, +1 por hueco de reserva libre. Si los tres están libres, +4 en total.' });

  // Variante opcional: estas dos salen a la mesa desde el principio y los campeones llegan tarde.
  const VARIANT = { cards: ['melenoro', 'machascua'], mentors: ['ines', 'leandro'] };

  return { COLORS, WILD, COLOR_NAMES, LINEAGES, SETUP, CARDS, ANCESTORS, MENTORS, VARIANT, ORIGINAL };
})((typeof LumbralTema !== 'undefined' ? LumbralTema : require('./tema.js')).active);
if (typeof module !== 'undefined') module.exports = LumbralData;
