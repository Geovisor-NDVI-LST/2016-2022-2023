const map = L.map('map').setView([4.644223, -75.607812], 2);

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

// ==========================
// CAPAS VACÍAS
// ==========================
const capaNDVI2016 = L.geoJSON(null);
const capaNDVI2022 = L.geoJSON(null);
const capaNDVI2023 = L.geoJSON(null);

const capaLST2016 = L.geoJSON(null);
const capaLST2022 = L.geoJSON(null);
const capaLST2023 = L.geoJSON(null);

const grupoBounds = L.featureGroup().addTo(map);

// ==========================
// FORMATO NUMÉRICO
// ==========================
function formatear3Decimales(valor) {
  const num = parseFloat(valor);
  return isNaN(num) ? 'Sin dato' : num.toFixed(3);
}

// ==========================
// FUNCIONES NDVI
// ==========================
function obtenerClase(feature) {
  const p = feature.properties || {};
  return (
    p["TIPOLOGÍA"] ??
    p["TIPOLOGIA"] ??
    p["Tipología"] ??
    p["tipología"] ??
    p["CLASE"] ??
    p["Clase"] ??
    p["clase"] ??
    p["TIPO"] ??
    p["Tipo"] ??
    p["tipo"] ??
    p["COBERTURA"] ??
    p["Cobertura"] ??
    p["cobertura"] ??
    ''
  ).toString().trim();
}

function obtenerSectorNDVI(feature) {
  const p = feature.properties || {};
  return (
    p["SECTOR"] ??
    p["Sector"] ??
    p["sector"] ??
    p["COMUNA"] ??
    p["Comuna"] ??
    p["comuna"] ??
    p["NOM_COMUNA"] ??
    p["nom_comuna"] ??
    ''
  ).toString().trim();
}

function obtenerNDVI(feature) {
  const p = feature.properties || {};
  const valor =
    p["ind"] ??
    p["IND"] ??
    p["NDVI"] ??
    p["ndvi"] ??
    p["MEAN"] ??
    p["mean"] ??
    p["MEDIAN"] ??
    p["median"] ??
    null;

  return formatear3Decimales(valor);
}

function getColorNDVI(clase) {
  const valor = (clase || '').toLowerCase().trim();

  if (valor === 'bosque') return '#1b5e20';
  if (valor === 'arbustos y patizales') return '#8bc34a';
  if (valor === 'construcción' || valor === 'construccion') return '#d32f2f';

  return '#bdbdbd';
}

function styleNDVI(feature) {
  return {
    fillColor: getColorNDVI(obtenerClase(feature)),
    weight: 1.2,
    opacity: 1,
    color: '#ffffff',
    dashArray: '',
    fillOpacity: 0.95
  };
}

// ==========================
// FUNCIONES LST
// ==========================
function normalizarRango(rango) {
  return (rango || '')
    .toString()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/–/g, '-')
    .replace(/—/g, '-')
    .replace(/ a /gi, ' - ')
    .replace(/ al /gi, ' - ')
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s*°\s*C/gi, '°C')
    .replace(/^\s+|\s+$/g, '');
}

function obtenerRangoLST(feature) {
  const p = feature.properties || {};

  return normalizarRango(
    p["RANGO"] ??
    p["Rango"] ??
    p["rango"] ??
    p["CLASE"] ??
    p["Clase"] ??
    p["clase"] ??
    p["CATEGORIA"] ??
    p["Categoria"] ??
    p["categoria"] ??
    p["categoría"] ??
    ''
  );
}

function obtenerSectorLST(feature) {
  const p = feature.properties || {};
  return (
    p["SECTOR"] ??
    p["Sector"] ??
    p["sector"] ??
    p["COMUNA"] ??
    p["Comuna"] ??
    p["comuna"] ??
    ''
  ).toString().trim();
}

function obtenerLST(feature) {
  const p = feature.properties || {};
  const valor =
    p["MEAN"] ??
    p["mean"] ??
    p["LST"] ??
    p["lst"] ??
    null;

  return formatear3Decimales(valor);
}

function getColorLST(rango) {
  const r = normalizarRango(rango);

  if (r.includes('10') && r.includes('13')) return '#2b83ba';
  if (r.includes('13') && r.includes('17')) return '#74add1';
  if (r.includes('17') && r.includes('20')) return '#abd9e9';
  if (r.includes('20') && r.includes('22')) return '#e0f3f8';
  if (r.includes('22') && r.includes('24')) return '#fee08b';
  if (r.includes('24') && r.includes('26')) return '#fdae61';
  if (r.includes('26') && r.includes('28')) return '#f46d43';
  if (r.includes('28') && r.includes('30')) return '#d73027';
  if (r.includes('30') && r.includes('32')) return '#a50026';

  return '#bdbdbd';
}

function styleLST(feature) {
  return {
    fillColor: getColorLST(obtenerRangoLST(feature)),
    weight: 1.2,
    opacity: 1,
    color: '#ffffff',
    dashArray: '',
    fillOpacity: 0.95
  };
}

// ==========================
// RESALTADO HOVER
// ==========================
function resaltarPoligono(e, tipo, anio) {
  const layer = e.target;

  layer.setStyle({
    weight: 1.8,
    color: '#444444',
    dashArray: '',
    fillOpacity: 1
  });

  if (tipo === 'NDVI') {
    infoNDVI.update(layer.feature.properties, anio);
  } else if (tipo === 'LST') {
    infoLST.update(layer.feature.properties, anio);
  }
}

function quitarResaltadoNDVI(e) {
  const layer = e.target;
  layer.setStyle(styleNDVI(layer.feature));
  infoNDVI.update();
}

function quitarResaltadoLST(e) {
  const layer = e.target;
  layer.setStyle(styleLST(layer.feature));
  infoLST.update();
}

// ==========================
// INFO NDVI
// ==========================
const infoNDVI = L.control({ position: 'topright' });

infoNDVI.onAdd = function () {
  this._div = L.DomUtil.create('div', 'info');
  this.update();
  return this._div;
};

infoNDVI.update = function (props, anio) {
  if (!props) {
    this._div.innerHTML =
      '<h4>ÍNDICE DE VEGETACIÓN NORMALIZADA</h4>Pasa el cursor sobre un polígono';
    return;
  }

  const tempFeature = { properties: props };

  this._div.innerHTML =
    '<h4>ÍNDICE DE VEGETACIÓN NORMALIZADA</h4>' +
    '<b>Año:</b> ' + (anio ?? 'Sin dato') + '<br>' +
    '<b>Tipología:</b> ' + (obtenerClase(tempFeature) || 'Sin dato') + '<br>' +
    '<b>Sector:</b> ' + (obtenerSectorNDVI(tempFeature) || 'Sin dato') + '<br>' +
    '<b>NDVI:</b> ' + obtenerNDVI(tempFeature);
};

infoNDVI.addTo(map);

// ==========================
// INFO LST
// ==========================
const infoLST = L.control({ position: 'topleft' });

infoLST.onAdd = function () {
  this._div = L.DomUtil.create('div', 'info');
  this.update();
  return this._div;
};

infoLST.update = function (props, anio) {
  if (!props) {
    this._div.innerHTML =
      '<h4>TEMPERATURA SUPERFICIAL TERRESTRE</h4>Pasa el cursor sobre un polígono';
    return;
  }

  const tempFeature = { properties: props };

  this._div.innerHTML =
    '<h4>TEMPERATURA SUPERFICIAL TERRESTRE</h4>' +
    '<b>Año:</b> ' + (anio ?? 'Sin dato') + '<br>' +
    '<b>Rango:</b> ' + (obtenerRangoLST(tempFeature) || 'Sin dato') + '<br>' +
    '<b>Sector:</b> ' + (obtenerSectorLST(tempFeature) || 'Sin dato') + '<br>' +
    '<b>LST°C:</b> ' + obtenerLST(tempFeature);
};

infoLST.addTo(map);

// ==========================
// EVENTOS NDVI
// ==========================
function onEachFeatureNDVI(anio) {
  return function (feature, layer) {
    const popupHtml =
      '<b>Año:</b> ' + anio + '<br>' +
      '<b>Tipología:</b> ' + (obtenerClase(feature) || 'Sin dato') + '<br>' +
      '<b>Sector:</b> ' + (obtenerSectorNDVI(feature) || 'Sin dato') + '<br>' +
      '<b>NDVI:</b> ' + obtenerNDVI(feature);

    layer.bindPopup(popupHtml);

    layer.on({
      mouseover: function (e) {
        resaltarPoligono(e, 'NDVI', anio);
      },
      mouseout: function (e) {
        quitarResaltadoNDVI(e);
      },
      click: function (e) {
        map.fitBounds(e.target.getBounds());
      }
    });
  };
}

// ==========================
// EVENTOS LST
// ==========================
function onEachFeatureLST(anio) {
  return function (feature, layer) {
    const popupHtml =
      '<b>Año:</b> ' + anio + '<br>' +
      '<b>Rango:</b> ' + (obtenerRangoLST(feature) || 'Sin dato') + '<br>' +
      '<b>Sector:</b> ' + (obtenerSectorLST(feature) || 'Sin dato') + '<br>' +
      '<b>LST°C:</b> ' + obtenerLST(feature);

    layer.bindPopup(popupHtml);

    layer.on({
      mouseover: function (e) {
        resaltarPoligono(e, 'LST', anio);
      },
      mouseout: function (e) {
        quitarResaltadoLST(e);
      },
      click: function (e) {
        map.fitBounds(e.target.getBounds());
      }
    });
  };
}

// ==========================
// CARGA DE CAPAS
// ==========================
function cargarCapa(archivo, capaDestino, estilo, onEachFactory, nombreCapa, visible = false) {
  fetch('./' + archivo)
    .then(response => {
      if (!response.ok) {
        throw new Error('No se pudo cargar ' + archivo + ' - Estado: ' + response.status);
      }
      return response.json();
    })
    .then(data => {
      capaDestino.addData(data);
      capaDestino.setStyle(estilo);

      capaDestino.eachLayer(layer => {
        onEachFactory(nombreCapa)(layer.feature, layer);
      });

      grupoBounds.addLayer(capaDestino);

      if (visible) {
        capaDestino.addTo(map);
      }

      const bounds = grupoBounds.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds);
      }
    })
    .catch(error => console.error('Error cargando ' + archivo + ':', error));
}

// ==========================
// CARGAR CAPAS
// ==========================
cargarCapa('NDVI2016.geojson', capaNDVI2016, styleNDVI, onEachFeatureNDVI, 'NDVI 2016', false);
cargarCapa('NDVI2022.geojson', capaNDVI2022, styleNDVI, onEachFeatureNDVI, 'NDVI 2022', false);
cargarCapa('NDVI2023.geojson', capaNDVI2023, styleNDVI, onEachFeatureNDVI, 'NDVI 2023', true);

cargarCapa('LST2016.geojson', capaLST2016, styleLST, onEachFeatureLST, 'LST 2016', false);
cargarCapa('LST2022.geojson', capaLST2022, styleLST, onEachFeatureLST, 'LST 2022', false);
cargarCapa('LST2023.geojson', capaLST2023, styleLST, onEachFeatureLST, 'LST 2023', false);

// ==========================
// CONTROLES Y LEYENDAS
// ==========================
const overlaysNDVI = {
  'NDVI 2016': capaNDVI2016,
  'NDVI 2022': capaNDVI2022,
  'NDVI 2023': capaNDVI2023
};

const overlaysLST = {
  'LST 2016': capaLST2016,
  'LST 2022': capaLST2022,
  'LST 2023': capaLST2023
};

const legendLST = L.control({ position: 'bottomleft' });

legendLST.onAdd = function () {
  const div = L.DomUtil.create('div', 'info legend');
  div.innerHTML = `
    <b>RANGO LST</b>
    <div class="legend-item"><span class="legend-color" style="background:#2b83ba;"></span><span class="legend-text">10°C - 13°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#74add1;"></span><span class="legend-text">13°C - 17°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#abd9e9;"></span><span class="legend-text">17°C - 20°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#e0f3f8;"></span><span class="legend-text">20°C - 22°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#fee08b;"></span><span class="legend-text">22°C - 24°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#fdae61;"></span><span class="legend-text">24°C - 26°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#f46d43;"></span><span class="legend-text">26°C - 28°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#d73027;"></span><span class="legend-text">28°C - 30°C</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#a50026;"></span><span class="legend-text">30°C - 32°C</span></div>
  `;
  return div;
};

legendLST.addTo(map);

const legendNDVI = L.control({ position: 'bottomright' });

legendNDVI.onAdd = function () {
  const div = L.DomUtil.create('div', 'info legend');
  div.innerHTML = `
    <b>TIPOLOGÍA NDVI</b>
    <div class="legend-item"><span class="legend-color" style="background:#1b5e20;"></span><span class="legend-text">Bosque</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#8bc34a;"></span><span class="legend-text">Arbustos y Patizales</span></div>
    <div class="legend-item"><span class="legend-color" style="background:#d32f2f;"></span><span class="legend-text">Construcción</span></div>
  `;
  return div;
};

legendNDVI.addTo(map);

L.control.layers(null, overlaysLST, {
  collapsed: false,
  position: 'bottomleft'
}).addTo(map);

L.control.layers(null, overlaysNDVI, {
  collapsed: false,
  position: 'bottomright'
}).addTo(map);