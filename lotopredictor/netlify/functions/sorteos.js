const { neon } = require('@neondatabase/serverless');

function getNumeros(s) {
  return [s.n1, s.n2, s.n3, s.n4, s.n5, s.n6];
}

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };

  const sql = neon(process.env.DATABASE_URL);

  if (event.httpMethod === 'GET') {
    try {
      const sorteos = await sql`SELECT * FROM sorteos ORDER BY fecha DESC LIMIT 100`;
      return { statusCode: 200, headers, body: JSON.stringify(sorteos) };
    } catch (e) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
    }
  }

  if (event.httpMethod === 'POST') {
    try {
      const { fecha, numeros, tipo = 'loto' } = JSON.parse(event.body);

      if (!fecha || !numeros || numeros.length !== 6)
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Se requieren fecha y 6 números' }) };

      const sorted = [...numeros].sort((a, b) => a - b);
      if (sorted.some(n => n < 1 || n > 40))
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Números deben estar entre 1 y 40' }) };
      if (new Set(sorted).size !== 6)
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Los números no pueden repetirse' }) };

      const [y, m, d] = fecha.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      const diaMap = { 0:'domingo',1:'lunes',2:'martes',3:'miercoles',4:'jueves',5:'viernes',6:'sabado' };
      const dia_semana = diaMap[date.getDay()];

      // Guardar sorteo
      const result = await sql`
        INSERT INTO sorteos (fecha, dia_semana, n1, n2, n3, n4, n5, n6, tipo)
        VALUES (${fecha}, ${dia_semana}, ${sorted[0]}, ${sorted[1]}, ${sorted[2]}, ${sorted[3]}, ${sorted[4]}, ${sorted[5]}, ${tipo})
        RETURNING *
      `;

      // Comparar con última predicción
      let comparacion = null;
      try {
        const pred = await sql`SELECT * FROM predicciones ORDER BY fecha_prediccion DESC LIMIT 1`;
        if (pred.length > 0) {
          const numPredichos = pred[0].resultado_json?.prediccion?.numeros || [];
          const aciertos = sorted.filter(n => numPredichos.includes(n));
          comparacion = {
            numerosPredichos: numPredichos,
            aciertos,
            cantidadAciertos: aciertos.length
          };
        }
      } catch (e) { /* no bloquear */ }

      // Llamar a predecir automáticamente para generar nueva predicción
      let nuevaPrediccion = null;
      try {
        const baseUrl = process.env.SITE_URL || 'http://localhost:8888';
        const predRes = await fetch(`${baseUrl}/.netlify/functions/predecir`, { method: 'POST' });
        if (predRes.ok) nuevaPrediccion = await predRes.json();
      } catch (e) { /* no bloquear si falla */ }

      return {
        statusCode: 201, headers,
        body: JSON.stringify({ sorteo: result[0], comparacion, nuevaPrediccion })
      };

    } catch (e) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
    }
  }

  return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
};
